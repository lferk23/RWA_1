import { KolekcijaDAO } from "./kolekcijaDAO.js";
import { KorisnikDAO } from "./korisnikDAO.js";
export class RestKolekcija {
    kdao;
    korisnikDAO;
    maxNaziv = 100;
    maxOpis = 500;
    maxUrl = 300;
    constructor() {
        this.kdao = new KolekcijaDAO();
        this.korisnikDAO = new KorisnikDAO();
    }
    dajIdKorisnikaIzSesije(zahtjev) {
        const sesija = zahtjev.session;
        if (sesija && sesija.idKorisnik != null) {
            return sesija.idKorisnik;
        }
        return null;
    }
    procitajId(param) {
        const broj = parseInt(param ?? "");
        return Number.isNaN(broj) ? null : broj;
    }
    async dohvatiKolekcijuIli404(id, odgovor) {
        const kolekcija = await this.kdao.daj(id);
        if (kolekcija == null) {
            odgovor.status(404).json({ greska: "Kolekcija ne postoji" });
            return null;
        }
        return kolekcija;
    }
    async provjeriUpravljanje(idKorisnik, idKolekcija, odgovor) {
        const smije = await this.kdao.korisnikUpravljaKolekcijom(idKorisnik, idKolekcija);
        if (!smije) {
            odgovor.status(403).json({ greska: "Zabranjen pristup" });
            return false;
        }
        return true;
    }
    async zahtijevajModeratorAdmin(zahtjev, odgovor) {
        const sesija = zahtjev.session;
        if (!sesija?.idKorisnik) {
            odgovor.status(401).json({ greska: "Prijavite se." });
            return null;
        }
        const korisnik = await this.korisnikDAO.dajPoId(sesija.idKorisnik);
        if (korisnik == null || ![2, 3].includes(korisnik.idTip_korisnika ?? -1)) {
            odgovor
                .status(403)
                .json({ greska: "Samo moderator ili administrator smije upravljati." });
            return null;
        }
        return korisnik.idKorisnik ?? null;
    }
    validirajKolekciju(kolekcija) {
        if (!kolekcija ||
            typeof kolekcija.naziv !== "string" ||
            kolekcija.naziv.trim() === "") {
            return "Neispravan naziv kolekcije";
        }
        if (kolekcija.naziv.length > this.maxNaziv) {
            return "Naziv je predug (max 100)";
        }
        if (kolekcija.opis && kolekcija.opis.length > this.maxOpis) {
            return "Opis je predug (max 500)";
        }
        if (kolekcija.javna != undefined &&
            ![0, 1, true, false].includes(kolekcija.javna)) {
            return "Neispravna vrijednost atributa javna";
        }
        if (kolekcija.istaknuta_slika != undefined &&
            kolekcija.istaknuta_slika !== null &&
            typeof kolekcija.istaknuta_slika !== "string") {
            return "Neispravna vrijednost atributa istaknuta_slika";
        }
        if (typeof kolekcija.istaknuta_slika === "string" &&
            kolekcija.istaknuta_slika.length > this.maxUrl) {
            return "URL slike je predug";
        }
        return null;
    }
    async getJavneKolekcije(zahtjev, odgovor) {
        odgovor.type("application/json");
        const kolekcije = await this.kdao.dajJavne();
        const rezultat = [];
        for (const k of kolekcije) {
            rezultat.push(this.pripremiKolekcijuZaIzlaz(k));
        }
        odgovor.status(200).json(rezultat);
    }
    async getMojeKolekcije(zahtjev, odgovor) {
        odgovor.type("application/json");
        const idKorisnik = this.dajIdKorisnikaIzSesije(zahtjev);
        if (idKorisnik == null) {
            odgovor.status(401).json({ greska: "Neautoriziran pristup" });
            return;
        }
        const kolekcije = await this.kdao.dajZaKorisnika(idKorisnik);
        const rezultat = [];
        for (const k of kolekcije) {
            rezultat.push(this.pripremiKolekcijuZaIzlaz(k));
        }
        odgovor.status(200).json(rezultat);
    }
    async getKolekcija(zahtjev, odgovor) {
        odgovor.type("application/json");
        const id = this.procitajId(zahtjev.params["id"]);
        if (id == null) {
            odgovor.status(417).json({ greska: "Neispravan identifikator" });
            return;
        }
        const kolekcija = await this.dohvatiKolekcijuIli404(id, odgovor);
        if (kolekcija == null) {
            return;
        }
        if (kolekcija.javna == 1) {
            odgovor.status(200).json(kolekcija);
            return;
        }
        const idKorisnik = this.dajIdKorisnikaIzSesije(zahtjev);
        if (idKorisnik == null) {
            odgovor.status(403).json({ greska: "Zabranjen pristup" });
            return;
        }
        const smije = await this.provjeriUpravljanje(idKorisnik, id, odgovor);
        if (!smije) {
            return;
        }
        odgovor.status(200).json(this.pripremiKolekcijuZaIzlaz(kolekcija));
    }
    async postKolekcije(zahtjev, odgovor) {
        odgovor.type("application/json");
        const idKorisnik = this.dajIdKorisnikaIzSesije(zahtjev);
        if (idKorisnik == null) {
            odgovor.status(401).json({ greska: "Neautoriziran pristup" });
            return;
        }
        const kolekcija = zahtjev.body;
        const greska = this.validirajKolekciju(kolekcija);
        if (greska != null) {
            odgovor.status(417).json({ greska: greska });
            return;
        }
        const javna = kolekcija.javna ? 1 : 0;
        await this.kdao.dodaj({
            naziv: kolekcija.naziv,
            opis: kolekcija.opis ?? null,
            javna: javna,
            istaknuta_slika: kolekcija.istaknuta_slika ?? null,
        }, idKorisnik);
        odgovor.status(201).json({ status: "uspjeh" });
    }
    async putKolekcija(zahtjev, odgovor) {
        odgovor.type("application/json");
        const idKorisnik = this.dajIdKorisnikaIzSesije(zahtjev);
        if (idKorisnik == null) {
            odgovor.status(401).json({ greska: "Neautoriziran pristup" });
            return;
        }
        const id = this.procitajId(zahtjev.params["id"]);
        if (id == null) {
            odgovor.status(417).json({ greska: "Neispravan identifikator" });
            return;
        }
        const kolekcija = await this.dohvatiKolekcijuIli404(id, odgovor);
        if (kolekcija == null) {
            return;
        }
        const smije = await this.provjeriUpravljanje(idKorisnik, id, odgovor);
        if (!smije) {
            return;
        }
        const podaciZaAzuriranje = zahtjev.body;
        const greska = this.validirajKolekciju(podaciZaAzuriranje);
        if (greska != null) {
            odgovor.status(417).json({ greska: greska });
            return;
        }
        const javna = podaciZaAzuriranje.javna ? 1 : 0;
        await this.kdao.azuriraj(id, {
            naziv: podaciZaAzuriranje.naziv,
            opis: podaciZaAzuriranje.opis ?? null,
            javna: javna,
            istaknuta_slika: podaciZaAzuriranje.istaknuta_slika ?? null,
        });
        odgovor.status(201).json({ status: "uspjeh" });
    }
    async deleteKolekcija(zahtjev, odgovor) {
        odgovor.type("application/json");
        const idKorisnik = this.dajIdKorisnikaIzSesije(zahtjev);
        if (idKorisnik == null) {
            odgovor.status(401).json({ greska: "Neautoriziran pristup" });
            return;
        }
        const id = this.procitajId(zahtjev.params["id"]);
        if (id == null) {
            odgovor.status(417).json({ greska: "Neispravan identifikator" });
            return;
        }
        const kolekcija = await this.dohvatiKolekcijuIli404(id, odgovor);
        if (kolekcija == null) {
            return;
        }
        const smije = await this.provjeriUpravljanje(idKorisnik, id, odgovor);
        if (!smije) {
            return;
        }
        await this.kdao.obrisi(id);
        odgovor.status(201).json({ status: "uspjeh" });
    }
    postKolekcijaId(zahtjev, odgovor) {
        odgovor.type("application/json");
        odgovor.status(405).json({ greska: "metoda nije dopuštena" });
    }
    async getSveKolekcijeAdmin(zahtjev, odgovor) {
        odgovor.type("application/json");
        const idK = await this.zahtijevajModeratorAdmin(zahtjev, odgovor);
        if (idK == null)
            return;
        const kolekcije = await this.kdao.dajSve();
        const rezultat = [];
        for (const k of kolekcije) {
            rezultat.push(this.pripremiKolekcijuZaIzlaz(k));
        }
        odgovor.status(200).json(rezultat);
    }
    async postKolekcijaAdmin(zahtjev, odgovor) {
        odgovor.type("application/json");
        const idK = await this.zahtijevajModeratorAdmin(zahtjev, odgovor);
        if (idK == null)
            return;
        const kolekcija = zahtjev.body;
        const greska = this.validirajKolekciju(kolekcija);
        if (greska != null) {
            odgovor.status(417).json({ greska: greska });
            return;
        }
        const javna = kolekcija.javna ? 1 : 0;
        const rez = await this.kdao.dodaj({
            naziv: kolekcija.naziv,
            opis: kolekcija.opis ?? null,
            javna: javna,
            istaknuta_slika: kolekcija.istaknuta_slika ?? null,
        }, undefined);
        odgovor
            .status(201)
            .json({ status: "uspjeh", idKolekcija: rez.idKolekcija });
    }
    async getKorisniciZaDodjelu(zahtjev, odgovor) {
        odgovor.type("application/json");
        const idK = await this.zahtijevajModeratorAdmin(zahtjev, odgovor);
        if (idK == null)
            return;
        const idParam = zahtjev.params["id"] ?? "";
        const idKolekcija = parseInt(idParam);
        if (Number.isNaN(idKolekcija)) {
            odgovor
                .status(417)
                .json({ greska: "Neispravan identifikator kolekcije" });
            return;
        }
        const kolekcija = await this.kdao.daj(idKolekcija);
        if (kolekcija == null) {
            odgovor.status(404).json({ greska: "Kolekcija ne postoji" });
            return;
        }
        const obicni = await this.korisnikDAO.dajSve();
        const dodijeljeni = await this.kdao.dajKorisnikeKolekcije(idKolekcija);
        odgovor.status(200).json({
            kolekcija: this.pripremiKolekcijuZaIzlaz(kolekcija),
            obicni: (() => {
                const lista = [];
                for (const k of obicni)
                    lista.push(this.mapirajKorisnikaBasic(k));
                return lista;
            })(),
            dodijeljeni: (() => {
                const lista = [];
                for (const k of dodijeljeni)
                    lista.push(this.mapirajKorisnikaBasic(k));
                return lista;
            })(),
        });
    }
    async postKorisnikUKolekciju(zahtjev, odgovor) {
        odgovor.type("application/json");
        const adminId = await this.zahtijevajModeratorAdmin(zahtjev, odgovor);
        if (adminId == null)
            return;
        const idParam = zahtjev.params["id"] ?? "";
        const idKolekcija = parseInt(idParam);
        const { idKorisnik } = zahtjev.body ?? {};
        if (Number.isNaN(idKolekcija) || idKorisnik == null) {
            odgovor.status(417).json({ greska: "Nedostaje identifikator" });
            return;
        }
        const kolekcija = await this.kdao.daj(idKolekcija);
        if (kolekcija == null) {
            odgovor.status(404).json({ greska: "Kolekcija ne postoji" });
            return;
        }
        await this.kdao.dodajKorisnikaUKolekciju(parseInt(idKorisnik), idKolekcija);
        odgovor.status(201).json({ status: "dodano" });
    }
    async deleteKorisnikIzKolekcije(zahtjev, odgovor) {
        odgovor.type("application/json");
        const adminId = await this.zahtijevajModeratorAdmin(zahtjev, odgovor);
        if (adminId == null)
            return;
        const idParam = zahtjev.params["id"] ?? "";
        const idKolekcija = parseInt(idParam);
        const idKorisnikParam = zahtjev.params["idKorisnik"] ?? "";
        const idKorisnik = parseInt(idKorisnikParam);
        if (Number.isNaN(idKolekcija) || Number.isNaN(idKorisnik)) {
            odgovor.status(417).json({ greska: "Neispravan identifikator" });
            return;
        }
        await this.kdao.ukloniKorisnikaIzKolekcije(idKorisnik, idKolekcija);
        odgovor.status(201).json({ status: "uklonjeno" });
    }
    mapirajKorisnikaBasic(k) {
        return {
            idKorisnik: k.idKorisnik ?? 0,
            korime: k.korime,
            ime: k.ime,
            prezime: k.prezime,
        };
    }
    pripremiKolekcijuZaIzlaz(kolekcija) {
        const slikaUrl = this.pripremiUrlSlike(kolekcija.istaknuta_slika);
        return { ...kolekcija, slikaUrl: slikaUrl };
    }
    pripremiUrlSlike(istaknutaSlika) {
        if (!istaknutaSlika || istaknutaSlika.trim() === "") {
            return "";
        }
        const cista = istaknutaSlika.trim();
        if (cista.startsWith("http://") || cista.startsWith("https://")) {
            return cista;
        }
        if (cista.startsWith("/")) {
            return cista;
        }
        return "/" + cista;
    }
}
//# sourceMappingURL=restKolekcija.js.map