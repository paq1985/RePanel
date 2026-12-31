import Foundation
import AuthenticationServices
import CryptoKit
import AppKit

enum CompanionError: Error { case auth, response, host }

struct Feed {
    var previous: Date?
    static func date(_ string: String) -> Date? {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime,.withFractionalSeconds]
        return f.date(from:string) ?? ISO8601DateFormatter().date(from:string)
    }
    mutating func update(_ rows:[[String:Any]], user:String?) -> Bool {
        let times = rows.compactMap { row -> Date? in
            if let user = user {
                guard let m = row["lastMessagePreview"] as? [String:Any],
                      let from = m["from"] as? [String:Any],
                      let sender = from["user"] as? [String:Any],
                      let id = sender["id"] as? String, id != user else { return nil }
                return Self.date(m["createdDateTime"] as? String ?? "")
            }
            return Self.date(row["receivedDateTime"] as? String ?? "")
        }
        let latest = times.max() ?? .distantPast
        let changed = previous.map { latest > $0 } ?? false
        previous = max(previous ?? .distantPast,latest)
        return changed
    }
}

final class RedirectBlock: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) { completionHandler(nil) }
}

@MainActor final class Graph: NSObject, ASWebAuthenticationPresentationContextProviding {
    private let http = URLSession(configuration:.ephemeral, delegate:RedirectBlock(), delegateQueue:nil)
    private var browser: ASWebAuthenticationSession?
    private var token = "", refresh = "", client = "", scope = "", user = ""
    private var expiry = Date.distantPast
    private var mail = Feed(), chat = Feed()
    var enabled = true
    let callback = "org.repanel.companion://auth"
    private var tenant = "organizations"
    private var login:String { "https://login.microsoftonline.com/\(tenant)/oauth2/v2.0/" }
    private var anchor: NSWindow?
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        if let w = NSApp.keyWindow { anchor = w; return w }
        let w = NSWindow(contentRect:NSRect(x:0,y:0,width:1,height:1),styleMask:.borderless,backing:.buffered,defer:false)
        anchor = w
        return w
    }
    func stop() { enabled = false; browser?.cancel(); browser = nil; refresh = ""; token = ""; user = ""; anchor = nil }
    func encode(_ data:Data) -> String {
        data.base64EncodedString().replacingOccurrences(of:"+",with:"-").replacingOccurrences(of:"/",with:"_").replacingOccurrences(of:"=",with:"")
    }
    func form(_ fields:[String:String]) -> String {
        let allowed = CharacterSet(charactersIn:"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~")
        return fields.map { $0.key+"="+($0.value.addingPercentEncoding(withAllowedCharacters:allowed) ?? "") }.joined(separator:"&")
    }
    func connect(id:String, directory:String, outlook:Bool, teams:Bool) async throws {
        guard UUID(uuidString:id) != nil, outlook || teams else { throw CompanionError.auth }
        if !directory.isEmpty {
            guard let uuid = UUID(uuidString:directory) else {throw CompanionError.auth}
            tenant = uuid.uuidString
        }
        client = id
        scope = "offline_access" + (outlook ? " Mail.ReadBasic" : "") + (teams ? " Chat.Read User.Read" : "")
        let state = UUID().uuidString
        let verifier = encode(Data((0..<48).map { _ in UInt8.random(in:0...255) }))
        let challenge = encode(Data(SHA256.hash(data:Data(verifier.utf8))))
        let query = form(["client_id":id,"response_type":"code","redirect_uri":callback,"state":state,
                          "scope":scope,"code_challenge":challenge,"code_challenge_method":"S256","prompt":"select_account"])
        let url = URL(string:login+"authorize?"+query)!
        let code:String = try await withCheckedThrowingContinuation { continuation in
            let session = ASWebAuthenticationSession(url:url,callbackURLScheme:"org.repanel.companion") { redirect,_ in
                guard let redirect, redirect.host == "auth", let params = URLComponents(url:redirect,resolvingAgainstBaseURL:false)?.queryItems,
                      params.first(where:{$0.name=="state"})?.value == state,
                      let code = params.first(where:{$0.name=="code"})?.value else {
                    continuation.resume(throwing:CompanionError.auth); return
                }
                continuation.resume(returning:code)
            }
            session.presentationContextProvider = self
            session.prefersEphemeralWebBrowserSession = true
            browser = session
            if !session.start() { continuation.resume(throwing:CompanionError.auth) }
        }
        browser = nil; anchor = nil
        try await exchange(["grant_type":"authorization_code","code":code,"redirect_uri":callback,"code_verifier":verifier])
        if teams {
            let profile = try await get("me?$select=id")
            guard let id = profile["id"] as? String else { throw CompanionError.auth }
            user = id
        }
    }
    private func request(_ req:URLRequest) async throws -> [String:Any] {
        guard enabled else { throw CompanionError.auth }
        let (data,response) = try await http.data(for:req)
        guard enabled, (response as? HTTPURLResponse)?.statusCode == 200,
              let value = try JSONSerialization.jsonObject(with:data) as? [String:Any] else { throw CompanionError.response }
        return value
    }
    private func exchange(_ fields:[String:String]) async throws {
        var req = URLRequest(url:URL(string:login+"token")!)
        req.httpMethod = "POST"
        req.setValue("application/x-www-form-urlencoded",forHTTPHeaderField:"Content-Type")
        req.httpBody = Data(form(fields.merging(["client_id":client,"scope":scope]) { a,_ in a }).utf8)
        let json = try await request(req)
        guard let access = json["access_token"] as? String else { throw CompanionError.auth }
        token = access; refresh = json["refresh_token"] as? String ?? refresh
        expiry = Date().addingTimeInterval((json["expires_in"] as? Double ?? 3600)-120)
    }
    private func get(_ path:String) async throws -> [String:Any] {
        if Date() >= expiry {
            guard !refresh.isEmpty else { throw CompanionError.auth }
            try await exchange(["grant_type":"refresh_token","refresh_token":refresh])
        }
        var req = URLRequest(url:URL(string:"https://graph.microsoft.com/v1.0/"+path)!)
        req.setValue("Bearer "+token,forHTTPHeaderField:"Authorization")
        return try await request(req)
    }
    func poll(teams:Bool) async throws -> Bool {
        let path = teams ? "me/chats?$top=20&$expand=lastMessagePreview&$orderby=lastMessagePreview/createdDateTime%20desc" :
            "me/mailFolders/inbox/messages?$top=10&$select=receivedDateTime&$orderby=receivedDateTime%20desc"
        let json = try await get(path)
        guard let rows = json["value"] as? [[String:Any]] else { throw CompanionError.response }
        return teams ? chat.update(rows,user:user) : mail.update(rows,user:nil)
    }
}
