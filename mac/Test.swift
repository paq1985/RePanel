import Foundation
@main struct Smoke {
    static func main() throws {
        var b = Battery()
        precondition(b.update("InternalBattery 80% AC Power") == nil)
        precondition(b.update("InternalBattery 75% Battery Power") != nil)
        precondition(b.update("InternalBattery 19% Battery Power") != nil)
        precondition(b.update("InternalBattery 18% Battery Power") == nil)
        print("Battery fixtures PASS")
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
