function RePanelAlerts() {
  var latest = null, unread = 0;
  this.update = function (notes) {
    var fresh = latest === null ? [] : notes.filter(function(n){return n.id > latest;});
    latest = notes.length ? notes[0].id : 0;
    unread += fresh.length;
    return {newest:fresh[0], unread:unread};
  };
  this.read = function () { unread = 0; };
}
if (typeof module !== 'undefined') module.exports = RePanelAlerts;
