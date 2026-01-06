import { __dirname } from "../zajednicko/esmPomocnik.js";
import ds from "fs/promises";
import path from "path";
export class HtmlUpravitelj {
    portRest;
    constructor(portRest) {
        this.portRest = portRest;
    }
    async pocetna(zahtjev, odgovor) {
        let pocetna = await this.ucitajStranicu("index");
        odgovor.cookie("portRest", this.portRest, { httpOnly: false });
        odgovor.send(pocetna);
    }
    async registracija(zahtjev, odgovor) {
        let stranica = await this.ucitajStranicu("registracija");
        odgovor.send(stranica);
    }
    async odjava(zahtjev, odgovor) {
        let stranica = await this.ucitajStranicu("odjava");
        odgovor.send(stranica);
    }
    async prijava(zahtjev, odgovor) {
        let stranica = await this.ucitajStranicu("prijava");
        odgovor.send(stranica);
    }
    async filmoviPretrazivanje(zahtjev, odgovor) {
        let stranica = await this.ucitajStranicu("filmoviPretrazivanje");
        odgovor.send(stranica);
    }
    async kolekcija(zahtjev, odgovor) {
        let stranica = await this.ucitajStranicu("kolekcija");
        odgovor.send(stranica);
    }
    async mojeKolekcije(zahtjev, odgovor) {
        let stranica = await this.ucitajStranicu("kolekcijeKorisnik");
        odgovor.send(stranica);
    }
    async adminKolekcije(zahtjev, odgovor) {
        let stranica = await this.ucitajStranicu("kolekcijeAdmin");
        odgovor.send(stranica);
    }
    async adminKorisnici(zahtjev, odgovor) {
        let stranica = await this.ucitajStranicu("korisniciAdmin");
        odgovor.send(stranica);
    }
    async dokumentacija(zahtjev, odgovor) {
        const stranica = await this.ucitajDokumentaciju();
        odgovor.send(stranica);
    }
    async ucitajStranicu(nazivStranice) {
        let stranice = [
            this.ucitajHTML(nazivStranice),
            this.ucitajHTML("navigacija"),
        ];
        let [stranica, nav] = await Promise.all(stranice);
        if (stranica != undefined && nav != undefined) {
            stranica = stranica.replace("#navigacija#", nav);
            return stranica;
        }
        return "";
    }
    ucitajHTML(htmlStranica) {
        return ds.readFile(__dirname() + "/html/" + htmlStranica + ".html", "utf-8");
    }
    async ucitajDokumentaciju() {
        const [stranica, nav] = await Promise.all([
            ds.readFile(path.resolve(process.cwd(), "dokumentacija/dokumentacija.html"), "utf-8"),
            this.ucitajHTML("navigacija"),
        ]);
        return stranica.replace("#navigacija#", nav);
    }
}
//# sourceMappingURL=htmlUpravitelj.js.map