import dsPromise from "fs/promises";
export class Konfiguracija {
    konf;
    constructor() {
        this.konf = this.initKonf();
    }
    initKonf() {
        return {
            tajniKljucSesija: "",
            tmdbApiKeyV3: "",
            tmdbApiKeyV4: "",
            stranicaLimit: "",
        };
    }
    dajKonf() {
        return this.konf;
    }
    async ucitajKonfiguraciju(putanja) {
        console.log(this.konf);
        var podaci = await dsPromise.readFile(putanja, {
            encoding: "utf-8",
        });
        this.pretvoriJSONkonfig(podaci);
        console.log(this.konf);
        this.provjeriPodatkeKonfiguracije();
    }
    pretvoriJSONkonfig(podaci) {
        let konf = {};
        const linije = podaci.split("\n");
        const nizPodataka = [];
        for (const linija of linije) {
            if (linija.trim() !== "") {
                nizPodataka.push(linija);
            }
        }
        for (let podatak of nizPodataka) {
            var podatakNiz = podatak.split("$");
            var naziv = podatakNiz[0];
            if (typeof naziv != "string" || naziv == "")
                continue;
            if (podatakNiz.length !== 2) {
                throw new Error(`Vrijednost parametra ${naziv} sadrži nedopušteni znak $`);
            }
            var vrijednost = podatakNiz[1] ?? "";
            if (vrijednost.includes("$")) {
                throw new Error(`Vrijednost parametra ${naziv} sadrži nedopušteni znak $`);
            }
            konf[naziv] = vrijednost;
        }
        this.konf = konf;
    }
    provjeriPodatkeKonfiguracije() {
        this.provjeriTajniKljuc();
        this.provjeriStranicaLimit();
        this.provjeriTMDBkljuceve();
    }
    provjeriTajniKljuc() {
        if (this.konf.tajniKljucSesija == undefined ||
            this.konf.tajniKljucSesija.trim() == "") {
            throw new Error("Fali tajniKljucSesija");
        }
        if (this.konf.tajniKljucSesija.length < 100 ||
            this.konf.tajniKljucSesija.length > 200) {
            throw new Error("tajniKljucSesija prekratak ili predug");
        }
        if (!/^[a-z0-9!%]+$/.test(this.konf.tajniKljucSesija)) {
            throw new Error("tajniKljucSesija sadrži nedozvoljene znakove");
        }
    }
    provjeriStranicaLimit() {
        if (this.konf.stranicaLimit == undefined ||
            this.konf.stranicaLimit.trim() == "") {
            throw new Error("Fali stranicaLimit");
        }
        const limit = parseInt(this.konf.stranicaLimit, 10);
        if (isNaN(limit)) {
            throw new Error("stranicaLimit nije broj");
        }
        if (limit < 10 || limit > 50) {
            throw new Error("stranicaLimit izvan raspona");
        }
    }
    provjeriTMDBkljuceve() {
        if (this.konf.tmdbApiKeyV3 == undefined ||
            this.konf.tmdbApiKeyV3.trim() == "") {
            throw new Error("tmdbApiKeyV3 nedostaje");
        }
        if (this.konf.tmdbApiKeyV4 == undefined ||
            this.konf.tmdbApiKeyV4.trim() == "") {
            throw new Error("tmdbApiKeyV4 nedostaje");
        }
    }
}
//# sourceMappingURL=konfiguracija.js.map