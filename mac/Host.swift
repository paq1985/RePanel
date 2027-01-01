import Foundation

final class Host {
    let process = Process(), input = Pipe(), output = Pipe()
    private var pending = Data()
    func start(url:URL,port:Int,cert:URL?,password:String,lan:Bool=false,receive:@escaping (String)->Void) throws {
        process.executableURL = url
        process.currentDirectoryURL = url.deletingLastPathComponent()
        process.arguments = ["--launcher","--mac-companion","--port",String(port)] + (lan ? ["--lan"] : [])
        if let cert {
            var env = ProcessInfo.processInfo.environment
            env["REPANEL_PFX"] = cert.path
            env["REPANEL_PFX_PASSWORD"] = password
            process.environment = env
        }
        process.standardInput = input
        process.standardOutput = output
        process.standardError = FileHandle.nullDevice
        output.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let data = handle.availableData
            if data.isEmpty {handle.readabilityHandler = nil; return}
            DispatchQueue.main.async {
                guard let self else {return}
                self.pending.append(data)
                while let i = self.pending.firstIndex(of:10) {
                    let line = String(decoding:self.pending[..<i],as:UTF8.self)
                    self.pending.removeSubrange(...i)
                    if line.hasPrefix("  Pairing code") || line.hasPrefix("  On your tablet:") || line == "REPANEL_READY" {receive(line)}
                }
            }
        }
        try process.run()
    }
    func write(_ value:String) {
        if process.isRunning { try? input.fileHandleForWriting.write(contentsOf:Data((value+"\n").utf8)) }
    }
    func send(_ source:String,_ title:String) {
        guard let data = try? JSONSerialization.data(withJSONObject:["Source":source,"Title":title,"Message":""]) else{return}
        write("notice "+data.base64EncodedString())
    }
    func stop() {try? input.fileHandleForWriting.close()}
}

struct Battery {
    var ac:Bool?, low = false
    mutating func update(_ text:String) -> String? {
        guard text.contains("InternalBattery"), let range = text.range(of:"[0-9]+%",options:.regularExpression),
              let level = Int(text[range].dropLast()) else {return nil}
        let mains = text.contains("AC Power")
        defer { ac = mains }
        if mains || level >= 25 {low = false}
        if !mains && level <= 20 && !low {low = true; return "Batteria al \(level)%"}
        if let ac,ac != mains {return mains ? "Alimentatore collegato" : "Alimentazione a batteria"}
        return nil
    }
}
