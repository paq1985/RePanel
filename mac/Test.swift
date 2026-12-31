import Foundation
@main struct Smoke {
    static func main() throws {
        var b = Battery()
        precondition(b.update("InternalBattery 80% AC Power") == nil)
        precondition(b.update("InternalBattery 75% Battery Power") != nil)
        precondition(b.update("InternalBattery 19% Battery Power") != nil)
        precondition(b.update("InternalBattery 18% Battery Power") == nil)
        var mail = Feed(), chat = Feed()
        let row = ["receivedDateTime":"2026-01-02T10:00:00Z"]
        precondition(!mail.update([row],user:nil))
        precondition(mail.update([["receivedDateTime":"2026-01-02T10:01:00Z"]],user:nil))
        precondition(!mail.update([row],user:nil))
        let msg:[String:Any] = ["lastMessagePreview":["from":["user":["id":"sender"]],"createdDateTime":"2026-01-02T10:02:00.002Z"]]
        precondition(!chat.update([msg],user:"sender"))
        precondition(chat.update([msg],user:"reader"))
        precondition(!chat.update([msg],user:"reader"))
        print("Battery and Graph fixtures PASS")
        let host = Host()
        try host.start(url:URL(fileURLWithPath:CommandLine.arguments[1]),port:18765,cert:nil,password:""){ line in
            if line.contains("Pairing code"){print(line);fflush(stdout)}
            if line == "REPANEL_READY" {
                host.send("Mac","Avviso di prova")
                print("READY");fflush(stdout)
            }
        }
        DispatchQueue.global().asyncAfter(deadline:.now()+35){host.stop();exit(1)}
        DispatchQueue.global().async {
            _ = readLine()
            host.stop();host.process.waitUntilExit();exit(host.process.terminationStatus)
        }
        dispatchMain()
    }
}
