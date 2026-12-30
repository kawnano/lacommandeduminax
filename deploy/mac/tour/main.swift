// Tour de contrôle de La Commande du Minax : l'app du Mac du PO.
// Une fenêtre qui affiche index.html (dans les ressources de l'app) et, à sa demande, lance
// deploy/mac/commande.sh depuis la copie du projet. Seules les actions listées ici sont possibles.
// Compilée sur le Mac par deploy/mac/installer-tour.sh (swiftc, sans Xcode).

import Cocoa
import CoreImage
import WebKit

let DEPOT = "__DEPOT__" // remplacé à l'installation par le dossier du projet
let ACTIONS_LECTURE: Set<String> = ["tableau", "historique", "sites"]
let SITES_AUTORISES: Set<String> = ["lacommandeduminax.com", "preprod.lacommandeduminax.com", "github.com"]

/// Lance commande.sh hors du fil principal et rend la sortie. En mode « flux », la sortie arrive
/// au fur et à mesure (ligne par ligne) : c'est le déroulé de la mise en ligne.
final class Lanceur: @unchecked Sendable {
    func lancer(_ arguments: [String], environnement: [String: String], flux: Bool,
                surMorceau: @escaping @Sendable (String) -> Void,
                surFin: @escaping @Sendable (Int32, String, String) -> Void) {
        DispatchQueue.global(qos: .userInitiated).async {
            let p = Process()
            p.executableURL = URL(fileURLWithPath: "/bin/bash")
            p.arguments = [DEPOT + "/deploy/mac/commande.sh"] + arguments
            p.currentDirectoryURL = URL(fileURLWithPath: DEPOT)
            var env = ProcessInfo.processInfo.environment
            env["PATH"] = "/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin"
            for (k, v) in environnement { env[k] = v }
            p.environment = env
            p.standardInput = FileHandle.nullDevice
            let sortie = Pipe()
            let erreurs = Pipe()
            p.standardOutput = sortie
            p.standardError = flux ? sortie : erreurs
            do { try p.run() } catch {
                surFin(127, "", "Impossible de lancer commande.sh : \(error.localizedDescription)")
                return
            }
            var texteErreurs = Data()
            let groupe = DispatchGroup()
            if !flux {
                groupe.enter()
                DispatchQueue.global().async {
                    texteErreurs = erreurs.fileHandleForReading.readDataToEndOfFile()
                    groupe.leave()
                }
            }
            var texteSortie = Data()
            if flux {
                // On n'envoie que des lignes entières, pour ne jamais couper un caractère accentué.
                var reste = Data()
                let h = sortie.fileHandleForReading
                while true {
                    let d = h.availableData
                    if d.isEmpty { break }
                    reste.append(d)
                    if let fin = reste.lastIndex(of: 0x0A) {
                        let morceau = reste[reste.startIndex...fin]
                        surMorceau(String(decoding: morceau, as: UTF8.self))
                        reste = Data(reste[reste.index(after: fin)...])
                    }
                }
                texteSortie = reste
            } else {
                texteSortie = sortie.fileHandleForReading.readDataToEndOfFile()
            }
            p.waitUntilExit()
            groupe.wait()
            surFin(p.terminationStatus, String(decoding: texteSortie, as: UTF8.self), String(decoding: texteErreurs, as: UTF8.self))
        }
    }
}

final class Pont: NSObject, WKScriptMessageHandler {
    weak var vue: WKWebView?
    let lanceur = Lanceur()
    var miseEnLigneEnCours = false

    func userContentController(_ controleur: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let d = message.body as? [String: Any],
              let id = d["id"] as? Int,
              let action = d["action"] as? String else { return }
        switch action {
        case _ where ACTIONS_LECTURE.contains(action):
            lancer(id, [action], [:], flux: false)
        case "production":
            guard !miseEnLigneEnCours,
                  let version = d["version"] as? String,
                  version.range(of: "^[0-9a-f]{40}$", options: .regularExpression) != nil,
                  let phrase = d["phrase"] as? String, !phrase.isEmpty else {
                fin(id, 2, "", "Demande refusée.")
                return
            }
            miseEnLigneEnCours = true
            // La phrase secrète ne passe que par l'environnement de cette commande (lu par phrase-env.sh pour ssh).
            lancer(id, ["production", version], ["MINAX_PHRASE": phrase], flux: true)
        case "iphone-relier", "iphone-retirer":
            guard let phrase = d["phrase"] as? String, !phrase.isEmpty else {
                fin(id, 2, "", "Demande refusée.")
                return
            }
            var arguments = [action]
            if action == "iphone-retirer" {
                guard let iphone = d["iphone"] as? String,
                      iphone.range(of: "^[A-Za-z0-9_-]{16,1400}$", options: .regularExpression) != nil else {
                    fin(id, 2, "", "Demande refusée.")
                    return
                }
                arguments.append(iphone)
            }
            lancer(id, arguments, ["MINAX_PHRASE": phrase], flux: false)
        case "qr":
            guard let texte = d["texte"] as? String, texte.count < 400, let image = codeQR(texte) else {
                fin(id, 2, "", "Code illisible.")
                return
            }
            fin(id, 0, image, "")
        case "copier":
            let texte = d["texte"] as? String ?? ""
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(texte, forType: .string)
            fin(id, 0, "", "")
        default:
            fin(id, 2, "", "Action inconnue.")
        }
    }

    func lancer(_ id: Int, _ arguments: [String], _ env: [String: String], flux: Bool) {
        lanceur.lancer(arguments, environnement: env, flux: flux,
            surMorceau: { [weak self] texte in
                DispatchQueue.main.async { self?.appeler("ligne", [id, texte]) }
            },
            surFin: { [weak self] code, sortie, erreurs in
                DispatchQueue.main.async {
                    if arguments.first == "production" { self?.miseEnLigneEnCours = false }
                    self?.fin(id, Int(code), sortie, erreurs)
                }
            })
    }

    /// Le code à scanner avec l'iPhone, dessiné par le Mac (aucun service extérieur), en image « data: ».
    func codeQR(_ texte: String) -> String? {
        guard let filtre = CIFilter(name: "CIQRCodeGenerator") else { return nil }
        filtre.setValue(Data(texte.utf8), forKey: "inputMessage")
        filtre.setValue("M", forKey: "inputCorrectionLevel")
        guard let image = filtre.outputImage?.transformed(by: CGAffineTransform(scaleX: 8, y: 8)),
              let png = NSBitmapImageRep(ciImage: image).representation(using: .png, properties: [:]) else { return nil }
        return "data:image/png;base64," + png.base64EncodedString()
    }

    func fin(_ id: Int, _ code: Int, _ sortie: String, _ erreurs: String) {
        appeler("fin", [id, code, sortie, erreurs])
    }

    func appeler(_ fonction: String, _ arguments: [Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: arguments),
              let json = String(data: data, encoding: .utf8) else { return }
        vue?.evaluateJavaScript("window.tour.\(fonction)(...\(json))", completionHandler: nil)
    }
}

/// Les liens ne s'ouvrent pas dans la fenêtre : seulement nos sites et GitHub, dans le navigateur du Mac.
final class Navigation: NSObject, WKNavigationDelegate, WKUIDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if url.isFileURL { decisionHandler(.allow); return }
        if url.scheme == "https", let hote = url.host, SITES_AUTORISES.contains(hote) {
            NSWorkspace.shared.open(url)
        }
        decisionHandler(.cancel)
    }
}

final class Delegue: NSObject, NSApplicationDelegate, NSWindowDelegate {
    var fenetre: NSWindow!
    var vue: WKWebView!
    let pont = Pont()
    let navigation = Navigation()

    func applicationDidFinishLaunching(_ notification: Notification) {
        construireMenu()
        let config = WKWebViewConfiguration()
        config.userContentController.add(pont, name: "tour")
        vue = WKWebView(frame: .zero, configuration: config)
        vue.navigationDelegate = navigation
        vue.uiDelegate = navigation
        vue.setValue(false, forKey: "drawsBackground")
        pont.vue = vue

        fenetre = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1240, height: 860),
                           styleMask: [.titled, .closable, .miniaturizable, .resizable],
                           backing: .buffered, defer: false)
        fenetre.title = "Tour de contrôle"
        fenetre.minSize = NSSize(width: 820, height: 600)
        fenetre.contentView = vue
        fenetre.delegate = self
        fenetre.setFrameAutosaveName("TourDeControle")
        if !fenetre.setFrameUsingName("TourDeControle") { fenetre.center() }
        fenetre.makeKeyAndOrderFront(nil)

        let ressources = Bundle.main.resourceURL!
        vue.loadFileURL(ressources.appendingPathComponent("tour/index.html"),
                        allowingReadAccessTo: ressources.appendingPathComponent("tour"))
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        if pont.miseEnLigneEnCours {
            let a = NSAlert()
            a.messageText = "Une mise en ligne est en cours"
            a.informativeText = "Attends la fin avant de fermer la Tour de contrôle."
            a.addButton(withTitle: "OK")
            a.runModal()
            return .terminateCancel
        }
        return .terminateNow
    }

    @objc func actualiser(_ sender: Any?) {
        vue.evaluateJavaScript("window.tour.rafraichir()", completionHandler: nil)
    }

    func construireMenu() {
        let principal = NSMenu()
        let app = NSMenuItem(); principal.addItem(app)
        let menuApp = NSMenu()
        menuApp.addItem(withTitle: "Masquer la Tour de contrôle", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        menuApp.addItem(.separator())
        menuApp.addItem(withTitle: "Quitter la Tour de contrôle", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        app.submenu = menuApp

        let edition = NSMenuItem(); principal.addItem(edition)
        let menuEdition = NSMenu(title: "Édition")
        menuEdition.addItem(withTitle: "Couper", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        menuEdition.addItem(withTitle: "Copier", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        menuEdition.addItem(withTitle: "Coller", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        menuEdition.addItem(withTitle: "Tout sélectionner", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        edition.submenu = menuEdition

        let affichage = NSMenuItem(); principal.addItem(affichage)
        let menuAffichage = NSMenu(title: "Affichage")
        let actualiser = NSMenuItem(title: "Actualiser", action: #selector(actualiser(_:)), keyEquivalent: "r")
        actualiser.target = self
        menuAffichage.addItem(actualiser)
        affichage.submenu = menuAffichage

        let fenetres = NSMenuItem(); principal.addItem(fenetres)
        let menuFenetres = NSMenu(title: "Fenêtre")
        menuFenetres.addItem(withTitle: "Réduire", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        fenetres.submenu = menuFenetres
        NSApp.windowsMenu = menuFenetres
        NSApp.mainMenu = principal
    }
}

let application = NSApplication.shared
let delegue = Delegue()
application.delegate = delegue
application.setActivationPolicy(.regular)
application.run()
