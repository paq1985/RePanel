import SwiftUI
import EventKit
import AppKit

private func rp(_ it:String,_ en:String)->String {
    let choice = UserDefaults.standard.string(forKey:"rpLanguage") ?? (Locale.preferredLanguages.first?.hasPrefix("it") == true ? "it" : "en")
    return choice == "it" ? it : en
}

@MainActor final class Panel: ObservableObject {
    @Published var status = rp("Fermo","Stopped")
    @Published var pin = ""
    @Published var addresses:[String] = []
    @Published var running = false
    @Published var ready = false
    @Published var lan = false
    @Published var cert:URL?
    @Published var password = ""
    @Published var calendar = false
    @Published var power = true
    @Published var calendarNote = ""
    private var host:Host?, battery = Battery()
    private let events = EKEventStore()
    private var sent = [Date:Date]()
    private var validUntil = Date.distantPast
    private var loop:Task<Void,Never>?

    func choose() {
        let picker = NSOpenPanel()
        picker.allowsMultipleSelection = false
        picker.canChooseDirectories = false
        if picker.runModal() == .OK {cert = picker.url}
    }
    func start() {
        guard host == nil else {return}
        let h = Host()
        host = h; running = true; status = rp("Avvio…","Starting…")
        h.process.terminationHandler = { [weak self,weak h] _ in
            Task { @MainActor in
                guard let self,let h,self.host === h else {return}
                let unexpected = self.running
                self.host = nil; self.reset()
                if unexpected {self.status = rp("Avvio interrotto. Verifica porta 8765 e certificato.","Startup failed. Check port 8765 and certificate.")}
            }
        }
        do {
            try h.start(url:Bundle.main.resourceURL!.appendingPathComponent("app/RePanel"),port:8765,
                        cert:lan ? cert : nil,password:password,lan:lan) { [weak self,weak h] line in
                guard let self,let h,self.host === h,self.running else {return}
                if line.contains("Pairing code") {
                    self.pin = String(line.suffix(8));self.validUntil = Date().addingTimeInterval(300)
                }
                if line.contains("On your tablet: ") {self.addresses.append(String(line.split(separator:" ").last!))}
                if line == "REPANEL_READY" {
                    self.ready = true
                    self.status = self.lan && self.addresses.isEmpty ? rp("Solo locale · nessuna rete privata","Local only · no private network") : rp("RePanel attivo","RePanel running")
                    self.loop = Task { [weak self] in
                        while !Task.isCancelled {
                            self?.tick()
                            try? await Task.sleep(nanoseconds:15_000_000_000)
                        }
                    }
                }
            }
        } catch {host = nil;reset();status = rp("Server non disponibile","Server unavailable")}
        password = ""
    }
    func reset(){
        running = false; ready = false; loop?.cancel(); pin = ""; addresses = []; status = rp("Fermo","Stopped")
        calendar = false; calendarNote = ""; battery = Battery()
    }
    func stop(){reset();host?.stop()}
    func newPin(){host?.write("pair")}
    func test(){host?.send("Mac",rp("Avviso di prova","Test alert"))}
    func setCalendar(_ on:Bool){
        calendar = on;calendarNote = ""
        if on {
            Task {
                let allowed = (try? await events.requestFullAccessToEvents()) == true
                guard calendar else {return}
                if !allowed {calendar = false;calendarNote = rp("Consenti Calendari in Privacy e sicurezza","Allow Calendars in Privacy & Security")}
                else {checkCalendar()}
            }
        }
    }
    func checkCalendar(){
        guard calendar, EKEventStore.authorizationStatus(for:.event) == .fullAccess else {return}
        let now = Date(), end = now.addingTimeInterval(600)
        sent = sent.filter{$0.key > now}
        let query = events.predicateForEvents(withStart:now,end:end,calendars:nil)
        for e in events.events(matching:query) where !e.isAllDay && e.status != .canceled {
            guard let start = e.startDate,start>now,start<=end,sent[start]==nil else {continue}
            sent[start] = now
            host?.send(rp("Calendario","Calendar"),rp("Evento tra ","Event in ") + "\(Int(ceil(start.timeIntervalSince(now)/60))) min")
        }
    }
    func tick(){
        if Date() >= validUntil {pin = ""}
        checkCalendar()
        if power {
            let p = Process(), pipe = Pipe()
            p.executableURL = URL(fileURLWithPath:"/usr/bin/pmset");p.arguments = ["-g","batt"];p.standardOutput = pipe
            if (try? p.run()) != nil {
                let text = String(decoding:pipe.fileHandleForReading.readDataToEndOfFile(),as:UTF8.self)
                if let title = battery.update(text) {host?.send("Mac",rp(title,title.replacingOccurrences(of:"Batteria al",with:"Battery at").replacingOccurrences(of:"Alimentazione a batteria",with:"On battery").replacingOccurrences(of:"Alimentatore collegato",with:"Power connected")))}
            }
        }
    }
}

@main @MainActor struct Companion: App {
    @AppStorage("rpLanguage") private var language = Locale.preferredLanguages.first?.hasPrefix("it") == true ? "it" : "en"
    @StateObject private var model = Panel()
    var body: some Scene {
        MenuBarExtra("RePanel",systemImage:"display") {
            VStack(alignment:.leading,spacing:11){
                Label("RePanel",systemImage:"display").font(.title2.bold())
                Text(model.status).foregroundStyle(.secondary)
                if !model.running {
                    Picker("Italiano / English",selection:$language){
                        Text("Italiano").tag("it")
                        Text("English").tag("en")
                    }.pickerStyle(.segmented).onChange(of:language){ _ in model.status = rp("Fermo","Stopped") }
                    Toggle(rp("Rete locale HTTPS","Local network HTTPS"),isOn:$model.lan)
                    if model.lan {
                        Button(model.cert?.lastPathComponent ?? rp("Certificato automatico · scegli PFX opzionale","Automatic certificate · select optional PFX")){model.choose()}
                        if model.cert != nil { SecureField(rp("Password certificato","Certificate password"),text:$model.password) }
                        Text(rp("Solo reti fidate. Include le interfacce VPN private.","Trusted networks only. Includes private VPN interfaces.")).font(.caption)
                    }
                    Button(rp("Avvia RePanel","Start RePanel")){model.start()}.buttonStyle(.borderedProminent)
                } else {
                    if model.ready {
                        HStack{
                            Text(model.pin.isEmpty ? rp("PIN scaduto","PIN expired") : "PIN "+model.pin).font(.title3.monospacedDigit())
                            Spacer()
                            Button(rp("Nuovo PIN","New PIN")){model.newPin()}
                        }
                        ForEach(model.addresses,id:\.self){addr in Text(addr).textSelection(.enabled)}
                        HStack {
                            Button(rp("Apri pannello","Open dashboard")){NSWorkspace.shared.open(URL(string:"http://127.0.0.1:8765")!)}.buttonStyle(.borderedProminent)
                            Button(rp("Prova avviso","Test alert")){model.test()}
                        }
                        Divider()
                        Text(rp("Avvisi sui dispositivi associati","Alerts on paired devices")).font(.headline)
                        Toggle(rp("Batteria e alimentazione","Battery and power"),isOn:$model.power)
                        Toggle(rp("Calendario · 10 min prima","Calendar · 10 min before"),isOn:Binding(get:{model.calendar},set:{model.setCalendar($0)}))
                        if !model.calendarNote.isEmpty {Text(model.calendarNote).font(.caption)}
                        Text(rp("Avvisi generici, senza titoli o testi. Tutti i pannelli associati li vedono.","Generic alerts, without titles or text. All paired panels see them.")).font(.caption).foregroundStyle(.secondary)
                    }
                    Button(rp("Ferma server","Stop server")){model.stop()}
                }
                Divider()
                Button(rp("Esci","Quit")){model.stop();NSApp.terminate(nil)}
            }.padding(16).frame(width:345)
        }.menuBarExtraStyle(.window)
    }
}
