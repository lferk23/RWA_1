import { KorisnikDAO } from "./korisnikDAO.js";
import * as kodovi from "../zajednicko/kodovi.js";
export class RestKorisnik {
    kdao;
    constructor() {
        this.kdao = new KorisnikDAO();
    }
    async zahtijevajAdmin(zahtjev, odgovor) {
        const sesija = zahtjev.session;
        if (!sesija?.idKorisnik) {
            odgovor.status(401).json({ greska: "Prijavite se." });
            return null;
        }
        const k = await this.kdao.dajPoId(sesija.idKorisnik);
        if (!k || k.idTip_korisnika !== 3) {
            odgovor
                .status(403)
                .json({ greska: "Samo administrator smije pristupiti." });
            return null;
        }
        return k;
    }
    getKorisnici(zahtjev, odgovor) {
        odgovor.type("application/json");
        this.zahtijevajAdmin(zahtjev, odgovor).then((admin) => {
            if (!admin)
                return;
            this.kdao.dajSve().then((korisnici) => {
                odgovor.send(JSON.stringify(korisnici));
            });
        });
    }
    async postKorisnici(zahtjev, odgovor) {
        odgovor.type("application/json");
        const { korime, lozinka, ime, prezime, email, adresa } = zahtjev.body ?? {};
        if (!this.provjeriRegistraciju(korime, lozinka, ime, prezime, email, adresa, odgovor)) {
            return;
        }
        let korisnik = await this.kdao.daj(korime);
        if (korisnik != null) {
            odgovor.status(409).json({ greska: "Korisničko ime zauzeto!" });
            return;
        }
        const sol = kodovi.generirajSol();
        const hash = kodovi.kreirajSHA256(lozinka, sol);
        const noviKorisnik = {
            ime: ime,
            prezime: prezime,
            adresa: adresa,
            email: email,
            korime: korime,
            lozinka: hash,
            sol: sol,
            blokiran: 0,
            neuspjesne_prijave: 0,
        };
        try {
            let poruka = await this.kdao.dodaj(noviKorisnik);
            odgovor.status(201).json(poruka);
        }
        catch (err) {
            if (err?.code === "SQLITE_CONSTRAINT") {
                const msg = String(err?.message ?? "").toLowerCase();
                if (msg.includes("foreign key")) {
                    odgovor.status(500).json({
                        greska: "Tip korisnika nije ispravno definiran u bazi.",
                    });
                    return;
                }
                odgovor.status(409).json({
                    greska: "Korisnik s tim emailom ili korisničkim imenom već postoji.",
                });
                return;
            }
            console.error(err);
            odgovor.status(500).json({ greska: "Greška pri spremanju korisnika" });
        }
    }
    deleteKorisnici(zahtjev, odgovor) {
        odgovor.type("application/json");
        odgovor.status(501);
        let poruka = { greska: "metoda nije implementirana" };
        odgovor.send(JSON.stringify(poruka));
    }
    putKorisnici(zahtjev, odgovor) {
        odgovor.type("application/json");
        odgovor.status(405).json({ greska: "metoda nije dopuštena" });
    }
    async getKorisnik(zahtjev, odgovor) {
        odgovor.type("application/json");
        let korime = zahtjev.params["korime"];
        if (korime == undefined) {
            odgovor.send({ greska: "Nepostojeće korime" });
            return;
        }
        let korisnik = await this.kdao.daj(korime);
        console.log(korisnik);
        odgovor.send(JSON.stringify(korisnik));
    }
    async getKorisnikPrijava(zahtjev, odgovor) {
        odgovor.type("application/json");
        let korime = zahtjev.params["korime"];
        if (!korime || korime.trim() === "") {
            odgovor
                .status(401)
                .json({ poruka: "Korisničko ime ne smije biti prazno!" });
            return;
        }
        const korisnik = await this.kdao.daj(korime);
        if (korisnik == null) {
            odgovor
                .status(401)
                .json({ poruka: "Pogrešno korisničko ime ili lozinka" });
            return;
        }
        if (korisnik.blokiran === 1) {
            odgovor
                .status(403)
                .json({ poruka: "Račun je blokiran, kontaktirajte administratora." });
            return;
        }
        const unesenaLozinka = kodovi.kreirajSHA256(zahtjev.body.lozinka, korisnik.sol ?? "moja sol");
        if (korisnik.lozinka !== unesenaLozinka) {
            await this.obradiNeuspjesnuPrijavu(korime, odgovor);
            return;
        }
        await this.kdao.postaviNeuspjesne(korime, 0);
        this.postaviSesiju(zahtjev, korisnik, odgovor);
    }
    status(zahtjev, odgovor) {
        odgovor.type("application/json");
        const sesija = zahtjev.session;
        if (sesija?.idKorisnik) {
            odgovor.json({
                prijavljen: true,
                korime: sesija.korime,
                uloga: sesija.uloga,
                ime: sesija.korisnik,
                idKorisnik: sesija.idKorisnik,
            });
        }
        else {
            odgovor.json({ prijavljen: false });
        }
    }
    postOdjava(zahtjev, odgovor) {
        odgovor.type("application/json");
        zahtjev.session.destroy((err) => {
            if (err) {
                odgovor.status(500).json({ greska: "Greška pri odjavi" });
            }
            else {
                odgovor.json({ poruka: "Uspješno ste odjavljeni." });
            }
        });
    }
    async getAdminKorisnici(zahtjev, odgovor) {
        odgovor.type("application/json");
        const admin = await this.zahtijevajAdmin(zahtjev, odgovor);
        if (admin == null)
            return;
        const korisnici = await this.kdao.dajSveSaTipom();
        odgovor.status(200).json(korisnici);
    }
    async blokiraj(zahtjev, odgovor) {
        odgovor.type("application/json");
        const admin = await this.zahtijevajAdmin(zahtjev, odgovor);
        if (admin == null)
            return;
        const idParam = zahtjev.params["id"] ?? "";
        const id = parseInt(idParam);
        if (Number.isNaN(id)) {
            odgovor.status(417).json({ greska: "Neispravan identifikator" });
            return;
        }
        if (admin.idKorisnik === id) {
            odgovor
                .status(403)
                .json({ greska: "Ne možete blokirati vlastiti račun." });
            return;
        }
        await this.kdao.postaviBlokiran(id, 1);
        odgovor.status(201).json({ status: "blokiran" });
    }
    async odblokiraj(zahtjev, odgovor) {
        odgovor.type("application/json");
        const admin = await this.zahtijevajAdmin(zahtjev, odgovor);
        if (admin == null)
            return;
        const idParam = zahtjev.params["id"] ?? "";
        const id = parseInt(idParam);
        if (Number.isNaN(id)) {
            odgovor.status(417).json({ greska: "Neispravan identifikator" });
            return;
        }
        await this.kdao.postaviBlokiran(id, 0);
        odgovor.status(201).json({ status: "odblokiran" });
    }
    async promijeniUlogu(zahtjev, odgovor) {
        odgovor.type("application/json");
        const admin = await this.zahtijevajAdmin(zahtjev, odgovor);
        if (admin == null)
            return;
        const idParam = zahtjev.params["id"] ?? "";
        const id = parseInt(idParam);
        if (Number.isNaN(id)) {
            odgovor.status(417).json({ greska: "Neispravan identifikator" });
            return;
        }
        const { novaUloga } = zahtjev.body ?? {};
        const trazenaUloga = novaUloga === "obican" ? "registrirani korisnik" : novaUloga;
        if (!["registrirani korisnik", "moderator"].includes(trazenaUloga)) {
            odgovor
                .status(417)
                .json({ greska: "Dozvoljene uloge: registrirani korisnik, moderator" });
            return;
        }
        const korisnik = await this.kdao.dajPoId(id);
        if (korisnik == null) {
            odgovor.status(404).json({ greska: "Korisnik ne postoji" });
            return;
        }
        if (korisnik.idTip_korisnika === 3) {
            odgovor
                .status(403)
                .json({ greska: "Administratoru se ne mijenja uloga." });
            return;
        }
        const idTip = await this.kdao.dajIdTipa(trazenaUloga);
        if (idTip == null) {
            odgovor.status(417).json({ greska: "Uloga ne postoji u bazi" });
            return;
        }
        await this.kdao.postaviTip(id, idTip);
        odgovor.status(201).json({ status: "uloga promijenjena" });
    }
    async odblokirajKorisnika(zahtjev, odgovor) {
        odgovor.type("application/json");
        const korime = zahtjev.params["korime"];
        if (!korime) {
            odgovor.status(417).json({ greska: "Nedostaje korime" });
            return;
        }
        let korisnik = null;
        const kaoBroj = parseInt(korime);
        if (!Number.isNaN(kaoBroj)) {
            korisnik = await this.kdao.dajPoId(kaoBroj);
        }
        else {
            korisnik = await this.kdao.daj(korime);
        }
        if (korisnik == null) {
            odgovor.status(404).json({ greska: "Korisnik ne postoji" });
            return;
        }
        if (!Number.isNaN(kaoBroj)) {
            await this.kdao.postaviBlokiran(kaoBroj, 0);
        }
        else {
            await this.kdao.resetirajNeuspjesne(korime);
        }
        odgovor.status(201).json({ status: "odblokiran" });
    }
    postKorisnik(zahtjev, odgovor) {
        odgovor.type("application/json");
        odgovor.status(405);
        let poruka = { greska: "metoda nije dopuštena" };
        odgovor.send(JSON.stringify(poruka));
    }
    deleteKorisnik(zahtjev, odgovor) {
        odgovor.type("application/json");
        if (zahtjev.params["korime"] != undefined) {
            this.kdao.obrisi(zahtjev.params["korime"]);
            let poruka = { ok: "obrisan" };
            odgovor.send(JSON.stringify(poruka));
            return;
        }
        odgovor.status(407);
        let poruka = { greska: "Nedostaje podatak" };
        odgovor.send(JSON.stringify(poruka));
    }
    putKorisnik(zahtjev, odgovor) {
        odgovor.type("application/json");
        let korime = zahtjev.params["korime"];
        if (korime == undefined) {
            odgovor.status(401);
            odgovor.send(JSON.stringify({ greska: "Krivi podaci!" }));
            return;
        }
        let podaci = zahtjev.body;
        let poruka = this.kdao.azuriraj(korime, podaci);
        odgovor.send(JSON.stringify(poruka));
    }
    postaviSesiju(zahtjev, korisnik, odgovor) {
        let sesija = zahtjev.session;
        sesija.korisnik = korisnik.ime + " " + korisnik.prezime;
        sesija.korime = korisnik.korime;
        sesija.idKorisnik = korisnik.idKorisnik ?? null;
        sesija.uloga = korisnik.idTip_korisnika ?? null;
        zahtjev.session.save((err) => {
            if (err) {
                console.error("Greška pri spremanju sesije:", err);
                odgovor.status(500).json({ poruka: "Greška pri prijavi" });
            }
            else {
                odgovor.json({ poruka: "Prijava uspješna" });
            }
        });
    }
    async obradiNeuspjesnuPrijavu(korime, odgovor) {
        await this.kdao.povecajNeuspjesne(korime);
        const azurirani = await this.kdao.daj(korime);
        if (azurirani && (azurirani.neuspjesne_prijave ?? 0) >= 3) {
            await this.kdao.blokirajKorisnika(korime);
            odgovor
                .status(403)
                .json({ poruka: "Račun je blokiran, kontaktirajte administratora." });
            return;
        }
        odgovor.status(401).json({ poruka: "Pogrešna lozinka" });
    }
    provjeriRegistraciju(korime, lozinka, ime, prezime, email, adresa, odgovor) {
        const reKorime = /^[a-zA-Z0-9._-]{3,30}$/;
        const reImePrezime = /^[A-Za-zČĆŽŠĐčćžšđ\\s'-]{1,50}$/;
        const reEmail = /^[^\s@]+@[^\s@]+$/;
        const reLozinka = /^.{3,100}$/;
        const reAdresa = /^.{1,100}$/;
        if (!reKorime.test(korime ?? "")) {
            odgovor.status(417).json({ greska: "Neispravno korisničko ime" });
            return false;
        }
        if (!reLozinka.test(lozinka ?? "")) {
            odgovor.status(417).json({ greska: "Lozinka mora imati barem 3 znaka" });
            return false;
        }
        if (!reImePrezime.test(ime ?? "") || !reImePrezime.test(prezime ?? "")) {
            odgovor.status(417).json({ greska: "Neispravno ime ili prezime" });
            return false;
        }
        if (!reEmail.test(email ?? "")) {
            odgovor.status(417).json({ greska: "Neispravan email" });
            return false;
        }
        if (!reAdresa.test(adresa ?? "")) {
            odgovor.status(417).json({ greska: "Neispravna adresa" });
            return false;
        }
        return true;
    }
}
//# sourceMappingURL=restKorisnik.js.map