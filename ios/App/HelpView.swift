import SwiftUI
import EggTimerCore
import EggTimerApp
import EggTimerCopy
import EggTimerShared

/// A section of Help, which a link on the main screen can open at.
enum HelpSection: String, CaseIterable, Hashable, Identifiable {
    case how, learn, reliable, odds, unsure, sources, thanks
    var id: String { rawValue }

    var titleKey: CopyKey {
        switch self {
        case .how: .`help.how.title`
        case .learn: .`help.learn.title`
        case .reliable: .`help.reliable.title`
        case .odds: .`help.odds.title`
        case .unsure: .`help.unsure.title`
        case .sources: .`help.sources.title`
        case .thanks: .`help.thanks.title`
        }
    }
}

/// Help: the whole story, opened on purpose (UI.md section 7), the web's
/// `#help` section for section and key for key. One control's meaning is its
/// (i); this is everything around it. Each section is a short gist, then a
/// smaller aside that names the method and links it.
struct HelpView: View {
    let planner: Planner
    /// Where to open: the advice link opens at the reliability section,
    /// whose top lists the changes that would help the setup on screen.
    var start: HelpSection?

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 28) {
                    motto
                    contents(proxy)
                    how.id(HelpSection.how)
                    learn.id(HelpSection.learn)
                    reliable.id(HelpSection.reliable)
                    odds.id(HelpSection.odds)
                    unsure.id(HelpSection.unsure)
                    sources.id(HelpSection.sources)
                    thanks.id(HelpSection.thanks)
                    privacy
                }
                .padding(20)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .onAppear {
                if let start { proxy.scrollTo(start, anchor: .top) }
            }
        }
        .tint(.primary)
        .barTitle(tr(.`help.title`))
        .navigationBarTitleDisplayMode(.inline)
    }

    /// The table of contents: each title, scrolling to its section.
    private func contents(_ proxy: ScrollViewProxy) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            ForEach(HelpSection.allCases) { section in
                Button(tr(section.titleKey)) {
                    withAnimation { proxy.scrollTo(section, anchor: .top) }
                }
                .tint(Palette.accent)
            }
        }
        .appFont(.subheadline, weight: .medium)
    }

    private var how: some View {
        section(.how) {
            para(tr(.`help.how.p1`))
            aside(tr(.`help.how.aside`))
            para(tr(.`help.how.p2`))
            aside(tr(.`help.how.aside2`))
        }
    }

    private var learn: some View {
        section(.learn) {
            para(tr(.`help.learn.p1`))
            aside(tr(.`help.learn.aside`))
        }
    }

    private var reliable: some View {
        section(.reliable) {
            para(tr(.`help.reliable.intro`))
            // Under a wild guess: the changes that would help the setup on
            // screen, from `protocolAdvice` in the core's Reach.swift - the
            // same list the web shows here.
            if !planner.advice.isEmpty {
                VStack(alignment: .leading, spacing: 8) {
                    subhead(tr(.`help.reliable.forYou`))
                    ForEach(planner.advice, id: \.self) { key in
                        HStack(alignment: .firstTextBaseline, spacing: 8) {
                            Text(verbatim: "•")
                            Text(tr(key)).fixedSize(horizontal: false, vertical: true)
                        }
                    }
                }
                .padding(12)
                .background(Palette.accent.opacity(0.12), in: RoundedRectangle(cornerRadius: 10))
            }
            subhead(tr(.`help.reliable.every.title`))
            para(tr(.`help.reliable.every`))
            subhead(tr(.`help.reliable.hot.title`))
            para(tr(.`help.reliable.hot`))
            subhead(tr(.`help.reliable.cold.title`))
            para(tr(.`help.reliable.cold`))
            subhead(tr(.`help.reliable.heatOff.title`))
            para(tr(.`help.reliable.heatOff`))
            subhead(tr(.`help.reliable.cooling.title`))
            para(tr(.`help.reliable.cooling`))
        }
    }

    /// How sure I am. The certainty line's link opens here.
    private var odds: some View {
        section(.odds) {
            para(tr(.`help.odds.p1`))
            para(tr(.`outcome.bracket`))
            para(tr(.`outcome.why`))
            para(tr(.`outcome.learning`))
            aside(tr(.`help.odds.aside`))
        }
    }

    private var unsure: some View {
        section(.unsure) {
            para(tr(.`help.unsure.counter`))
            para(tr(.`help.unsure.eggCup`))
            para(tr(.`help.unsure.bowl`))
            para(tr(.`help.unsure.heatOff`))
            para(tr(.`help.unsure.white`))
            para(tr(.`help.unsure.sousVide`, ["floor": .text(planner.show(.temperature, sousVideModelFloorC))]))
        }
    }

    /// As README.md section 10 and references.bib give them, and as the web
    /// links them; nothing else. From help-sources.json, which the web
    /// bundles too: citations, the same in every language, so not copy.
    private var sources: some View {
        section(.sources) {
            para(tr(.`help.sources.intro`))
            VStack(alignment: .leading, spacing: 10) {
                ForEach(HelpSource.all, id: \.url) { source($0) }
            }
        }
    }

    /// Who and what the app rests on, as the web lists them: from
    /// help-acknowledgements.json, which the web bundles too. A name is data,
    /// the same in every language; what it gave is a key of the catalogue.
    private var thanks: some View {
        section(.thanks) {
            subhead(tr(.`help.thanks.people.title`))
            thanksList(HelpThanks.all.people)
            subhead(tr(.`help.thanks.science.title`))
            thanksList(HelpThanks.all.science)
            subhead(tr(.`help.thanks.software.title`))
            thanksList(HelpThanks.all.software)
            aside(tr(.`help.thanks.sounds`))
        }
    }

    private func thanksList(_ entries: [HelpThanks.Entry]) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            ForEach(entries, id: \.name) { thanksEntry($0) }
        }
    }

    /// A name, linked where it has an address, over what it gave: a key, or
    /// for a person who checked a translation, that language by its own name,
    /// as the language menu has it.
    private func thanksEntry(_ e: HelpThanks.Entry) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            if let url = e.url.flatMap(URL.init(string:)) {
                Link(destination: url) {
                    Text(e.name).appFont(.footnote, weight: .semibold).underline()
                }
                .tint(.primary)
            } else {
                Text(e.name).appFont(.footnote, weight: .semibold)
            }
            if let words = thanksWords(e) {
                Text(words).appFont(.footnote).fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private func thanksWords(_ e: HelpThanks.Entry) -> Words? {
        if let key = e.key.flatMap(CopyKey.init(rawValue:)) { return tr(key) }
        if let language = languages.first(where: { $0.tag == e.language }) {
            return tr(.`help.thanks.checked`, ["language": .text(tr(language.name))])
        }
        return nil
    }

    /// The last thing on the page, as on the web: the privacy page, which
    /// lives on the web app's site (privacy/index.html), plain English and
    /// outside the catalogue. `Link` hands it to Safari. Settings links it
    /// too, under sharing.
    private var privacy: some View {
        VStack(alignment: .leading, spacing: 0) {
            Divider()
            Link(destination: Self.privacyURL) {
                Text(tr(.`help.privacy`))
                    .appFont(.subheadline, weight: .semibold)
                    .underline()
            }
            .tint(Palette.accent)
            .padding(.top, 14)
            // Who made it, as on the web: the name links the owner's blog,
            // which `linked` hands to Safari like Help's other links.
            Text(linked(tr(.`help.credit`)))
                .appFont(.footnote)
                .foregroundStyle(.secondary)
                .padding(.top, 10)
        }
    }

    /// The motto, under the title, as on the web.
    private var motto: some View {
        Text(tr(.`help.motto`))
            .appFont(.subheadline, italic: true)
            .foregroundStyle(.secondary)
            .padding(.bottom, -12)
    }

    static let privacyURL = URL(string: "https://actualeggtimer.netlify.app/privacy")!

    // MARK: - Pieces

    private func section<Content: View>(
        _ which: HelpSection, @ViewBuilder _ content: () -> Content
    ) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(tr(which.titleKey))
                .appFont(.title3, weight: .semibold)
                .accessibilityAddTraits(.isHeader)
            content()
        }
    }

    /// In 1750, whose face has no bold, in italic, as a printer of the day
    /// told a head from its paragraph; the web does the same.
    private func subhead(_ text: Words) -> some View {
        Text(text)
            .appFont(.subheadline, weight: .semibold, italic: isPeriod(Copy.activeLocale))
            .padding(.top, 4)
            .accessibilityAddTraits(.isHeader)
    }

    /// A paragraph, its links tappable.
    private func para(_ text: Words) -> some View {
        Text(linked(text))
            .fixedSize(horizontal: false, vertical: true)
    }

    /// The technical aside: smaller and secondary, as the web's `p.aside`.
    private func aside(_ text: Words) -> some View {
        Text(linked(text))
            .appFont(.footnote)
            .foregroundStyle(.secondary)
            .fixedSize(horizontal: false, vertical: true)
    }

    private func source(_ s: HelpSource) -> some View {
        Link(destination: URL(string: s.url)!) {
            Text(s.text)
                .appFont(.footnote)
                .underline()
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}

/// Help's acknowledgements: who helped, the science and the software, each
/// a name, perhaps an address, and the key of what it gave or the language a
/// person checked.
struct HelpThanks: Decodable {
    struct Entry: Decodable {
        let name: String
        let url: String?
        let key: String?
        let language: String?
    }
    let people: [Entry]
    let science: [Entry]
    let software: [Entry]

    /// help-acknowledgements.json from the repo root, bundled
    /// (ios/project.yml); empty if it is missing, which `npm run ios:build`'s
    /// check of the bundle fails.
    static let all: HelpThanks = {
        guard let url = Bundle.main.url(forResource: "help-acknowledgements", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let file = try? JSONDecoder().decode(HelpThanks.self, from: data) else {
            return HelpThanks(people: [], science: [], software: [])
        }
        return file
    }()
}

/// One of Help's sources: its citation, and the address it links to.
struct HelpSource: Decodable {
    let url: String
    let text: String

    /// help-sources.json from the repo root, bundled (ios/project.yml); none
    /// if it is missing, which `npm run ios:build`'s check of the bundle fails.
    static let all: [HelpSource] = {
        struct File: Decodable { let sources: [HelpSource] }
        guard let url = Bundle.main.url(forResource: "help-sources", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let file = try? JSONDecoder().decode(File.self, from: data) else { return [] }
        return file.sources
    }()
}
