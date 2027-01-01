using System.Globalization;
using System.Text.Json;

internal record WeatherQuery(string? City,double? Lat,double? Lon);
internal static class Weather
{
    static readonly HttpClient Client=new(new HttpClientHandler{AllowAutoRedirect=false})
        { Timeout=TimeSpan.FromSeconds(8),MaxResponseContentBufferSize=131072 };
    static readonly SemaphoreSlim Gate=new(1,1);
    static readonly Dictionary<string,(DateTimeOffset Until,object Data)> Cache=new();
    static DateTimeOffset next;
    static async Task<JsonDocument> Get(string uri,CancellationToken cancel)
        => JsonDocument.Parse(await Client.GetByteArrayAsync(uri,cancel));
    internal static async Task<IResult> Read(WeatherQuery query,CancellationToken cancel)
    {
        var city=query.City?.Trim()??"";
        var lat=query.Lat??double.NaN;
        var lon=query.Lon??double.NaN;
        if(city.Length>70 || (city.Length==0 && !(Math.Abs(lat)<=90 && Math.Abs(lon)<=180)))return Results.BadRequest();
        string Key() => FormattableString.Invariant($"latitude={lat:F2}&longitude={lon:F2}");
        var key=city.Length>0?"city:"+city.ToLowerInvariant():Key();
        await Gate.WaitAsync(cancel);
        try{
            var now=DateTimeOffset.UtcNow;
            if(Cache.TryGetValue(key,out var hit)&&hit.Until>now)return Results.Ok(hit.Data);
            if(now<next)return Results.StatusCode(429);
            next=now.AddSeconds(2);
            if(city.Length>0){
                using var geo=await Get("https://geocoding-api.open-meteo.com/v1/search?count=1&name="+Uri.EscapeDataString(city),cancel);
                if(!geo.RootElement.TryGetProperty("results",out var items)||items.GetArrayLength()==0)return Results.NotFound();
                var place=items[0];
                lat=place.GetProperty("latitude").GetDouble();lon=place.GetProperty("longitude").GetDouble();
                var placeName=place.GetProperty("name").GetString()??city;
                city=place.TryGetProperty("country_code",out var cc)&&!string.IsNullOrWhiteSpace(cc.GetString())
                    ? placeName+" · "+cc.GetString() : placeName;
            }
            using var response=await Get("https://api.open-meteo.com/v1/forecast?"+Key()+"&current=temperature_2m,weather_code",cancel);
            var current=response.RootElement.GetProperty("current");
            var data=new { name=city,temperature_2m=current.GetProperty("temperature_2m").GetDouble(),
                weather_code=current.GetProperty("weather_code").GetInt32(),ts=now.ToUnixTimeMilliseconds() };
            if(Cache.Count>=64)Cache.Clear();
            Cache[key]=(now.AddMinutes(15),data);
            return Results.Ok(data);
        }catch(Exception e) when(e is HttpRequestException or JsonException or KeyNotFoundException or InvalidOperationException or OperationCanceledException or FormatException){
            return Results.StatusCode(503);
        }finally{Gate.Release();}
    }
}
