import SwiftUI
import EventKit
import AppKit

@MainActor final class Panel: ObservableObject {
    @Published var status = "Fermo"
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
    @Published var client = UserDefaults.standard.string(forKey:"clientID") ?? ""
    @Published var directory = UserDefaults.standard.string(forKey:"directoryID") ?? ""
    @Published var teams = false
    @Published var mail = false
    @Published var graphStatus = ""
    @Published var connected = false
    private var host:Host?, battery = Battery(), graph:Graph?
    private let events = EKEventStore()
    private var sent = [Date:Date]()
    private var validUntil = Date.distantPast
    private var loop:Task<Void,Never>?
    private var auth:Task<Void,Never>?

    func choose() {
        let picker = NSOpenPanel()
        picker.allowsMultipleSelection = false
        picker.canChooseDirectories = false
        if picker.runModal() == .OK {cert = picker.url}
    }
    func start() {
        guard host == nil, !lan || cert != nil else {return}
        let h = Host()
        host = h; running = true; status = "Avvio…"
        h.process.terminationHandler = { [weak self,weak h] _ in
            Task { @MainActor in
                guard let self,let h,self.host === h else {return}
                let unexpected = self.running
                self.host = nil; self.reset()
                if unexpected {self.status = "Avvio interrotto. Verifica porta 8765 e certificato."}
            }
        }
        do {
            try h.start(url:Bundle.main.resourceURL!.appendingPathComponent("app/RePanel"),port:8765,
                        cert:lan ? cert : nil,password:password) { [weak self,weak h] line in
                guard let self,let h,self.host === h,self.running else {return}
                if line.contains("Pairing code") {
                    self.pin = String(line.suffix(8));self.validUntil = Date().addingTimeInterval(300)
                }
                if line.contains("On your tablet: ") {self.addresses.append(String(line.split(separator:" ").last!))}
                if line == "REPANEL_READY" {
                    self.ready = true
                    self.status = self.lan && self.addresses.isEmpty ? "Solo locale · nessuna rete privata" : "RePanel attivo"
                    self.loop = Task { [weak self] in
                        while !Task.isCancelled {
                            self?.tick()
                            try? await Task.sleep(nanoseconds:15_000_000_000)
                        }
                    }
                }
            }
        } catch {host = nil;reset();status = "Server non disponibile"}
        password = ""
    }
    func reset(){
        running = false; ready = false; loop?.cancel(); pin = ""; addresses = []; status = "Fermo"
        calendar = false; calendarNote = ""; battery = Battery(); disconnect()
    }
    func stop(){reset();host?.stop()}
    func newPin(){host?.write("pair")}
    func test(){host?.send("Mac","Avviso di prova")}
    func setCalendar(_ on:Bool){
        calendar = on;calendarNote = ""
        if on {
            Task {
                let allowed = (try? await events.requestFullAccessToEvents()) == true
                guard calendar else {return}
                if !allowed {calendar = false;calendarNote = "Consenti Calendari in Privacy e sicurezza"}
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
            host?.send("Calendario","Evento tra \(Int(ceil(start.timeIntervalSince(now)/60))) min")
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
                if let title = battery.update(text) {host?.send("Mac",title)}
            }
        }
    }
    func disconnect(){
        auth?.cancel();graph?.stop();graph = nil;connected = false;graphStatus = ""
    }
    func login(){
        let g = Graph()
        graph = g; connected = true; graphStatus = "Accesso Microsoft…"
        UserDefaults.standard.set(client,forKey:"clientID")
        UserDefaults.standard.set(directory,forKey:"directoryID")
        auth = Task {
            do { try await g.connect(id:client,directory:directory,outlook:mail,teams:teams) }
            catch {if graph === g {disconnect();graphStatus = "Verifica accesso, ID e permessi"};return}
            while !Task.isCancelled && graph === g {
                var failures = [String]()
                for isChat in [false,true] where isChat ? teams : mail {
                    let name = isChat ? "Teams" : "Outlook"
                    do {
                        if try await g.poll(teams:isChat),graph === g {
                            host?.send(name,isChat ? "Nuovo messaggio in chat" : "Nuova email")
                        }
                    } catch {failures.append(name)}
                }
                guard graph === g else {return}
                graphStatus = failures.isEmpty ? "Ultimo controllo " + Date().formatted(date:.omitted,time:.shortened) : "Riprova tra 1 min · "+failures.joined(separator:", ")
                try? await Task.sleep(nanoseconds:60_000_000_000)
            }
        }
    }
}

@main @MainActor struct Companion: App {
    @StateObject private var model = Panel()
    var body: some Scene {
        MenuBarExtra("RePanel",systemImage:"display") {
            VStack(alignment:.leading,spacing:11){
                Label("RePanel",systemImage:"display").font(.title2.bold())
                Text(model.status).foregroundStyle(.secondary)
                if !model.running {
                    Toggle("Rete locale HTTPS",isOn:$model.lan)
                    if model.lan {
                        Button(model.cert?.lastPathComponent ?? "Scegli certificato PFX"){model.choose()}
                        SecureField("Password certificato",text:$model.password)
                        Text("Solo reti fidate. Include le interfacce VPN private.").font(.caption)
                    }
                    Button("Avvia RePanel"){model.start()}.disabled(model.lan && model.cert == nil).buttonStyle(.borderedProminent)
                } else {
                    if model.ready {
                        HStack{
                            Text(model.pin.isEmpty ? "PIN scaduto" : "PIN "+model.pin).font(.title3.monospacedDigit())
                            Spacer()
                            Button("Nuovo PIN"){model.newPin()}
                        }
                        ForEach(model.addresses,id:\.self){addr in Text(addr).textSelection(.enabled)}
                        HStack {
                            Button("Apri pannello"){NSWorkspace.shared.open(URL(string:"http://127.0.0.1:8765")!)}.buttonStyle(.borderedProminent)
                            Button("Prova avviso"){model.test()}
                        }
                        Divider()
                        Text("Avvisi sui dispositivi associati").font(.headline)
                        Toggle("Batteria e alimentazione",isOn:$model.power)
                        Toggle("Calendario · 10 min prima",isOn:Binding(get:{model.calendar},set:{model.setCalendar($0)}))
                        if !model.calendarNote.isEmpty {Text(model.calendarNote).font(.caption)}
                        Divider()
                        Text("Microsoft 365 · facoltativo").font(.headline)
                        if !model.connected {
                            TextField("ID applicazione Entra",text:$model.client)
                            TextField("ID tenant · facoltativo",text:$model.directory)
                            HStack{Toggle("Outlook",isOn:$model.mail);Toggle("Teams",isOn:$model.teams)}
                            Button("Accedi con Microsoft"){model.login()}.disabled(UUID(uuidString:model.client)==nil || (!model.mail && !model.teams))
                        } else {Button("Disconnetti Microsoft"){model.disconnect()}}
                        Text(model.graphStatus).font(.caption)
                        Text("Avvisi generici, senza titoli o testi. Tutti i pannelli associati li vedono.").font(.caption).foregroundStyle(.secondary)
                    }
                    Button("Ferma server"){model.stop()}
                }
                Divider()
                Button("Esci"){model.stop();NSApp.terminate(nil)}
            }.padding(16).frame(width:345)
        }.menuBarExtraStyle(.window)
    }
}
