import dsPromise from "fs/promises";

type tipKonf = {
	tajniKljucSesija: string;
	tmdbApiKeyV3: string;
	tmdbApiKeyV4: string;
	stranicaLimit: string;
};

export class Konfiguracija {
	private konf: tipKonf;
	constructor() {
		this.konf = this.initKonf();
	}

	private initKonf() {
		return {
			tajniKljucSesija: "",
			tmdbApiKeyV3: "",
			tmdbApiKeyV4: "",
			stranicaLimit: "",
		};
	}

	public dajKonf() {
		return this.konf;
	}

	public async ucitajKonfiguraciju(putanja: string) {
		console.log(this.konf);

		var podaci: string = await dsPromise.readFile(putanja, {
			encoding: "utf-8",
		});
		this.pretvoriJSONkonfig(podaci);
		console.log(this.konf);
		this.provjeriPodatkeKonfiguracije();
	}

	private pretvoriJSONkonfig(podaci: string) {
		let konf: { [kljuc: string]: string } = {};
		const linije = podaci.split("\n");
		const nizPodataka: string[] = [];
		for (const linija of linije) {
			if (linija.trim() !== "") {
				nizPodataka.push(linija);
			}
		}
		for (let podatak of nizPodataka) {
			var podatakNiz = podatak.split("$");
			var naziv = podatakNiz[0];
			if (typeof naziv != "string" || naziv == "") continue;
			if (podatakNiz.length !== 2) {
				throw new Error(
					`Vrijednost parametra ${naziv} sadrži nedopušteni znak $`
				);
			}
			var vrijednost: string = podatakNiz[1] ?? "";
			if (vrijednost.includes("$")) {
				throw new Error(
					`Vrijednost parametra ${naziv} sadrži nedopušteni znak $`
				);
			}
			konf[naziv] = vrijednost;
		}

		this.konf = konf as tipKonf;
	}

	private provjeriPodatkeKonfiguracije() {
		this.provjeriTajniKljuc();
		this.provjeriStranicaLimit();
		this.provjeriTMDBkljuceve();
	}

	private provjeriTajniKljuc() {
		if (
			this.konf.tajniKljucSesija == undefined ||
			this.konf.tajniKljucSesija.trim() == ""
		) {
			throw new Error("Fali tajniKljucSesija");
		}

		if (
			this.konf.tajniKljucSesija.length < 100 ||
			this.konf.tajniKljucSesija.length > 200
		) {
			throw new Error("tajniKljucSesija prekratak ili predug");
		}

		if (!/^[a-z0-9!%]+$/.test(this.konf.tajniKljucSesija)) {
			throw new Error("tajniKljucSesija sadrži nedozvoljene znakove");
		}
	}

	private provjeriStranicaLimit() {
		if (
			this.konf.stranicaLimit == undefined ||
			this.konf.stranicaLimit.trim() == ""
		) {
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

	private provjeriTMDBkljuceve() {
		if (
			this.konf.tmdbApiKeyV3 == undefined ||
			this.konf.tmdbApiKeyV3.trim() == ""
		) {
			throw new Error("tmdbApiKeyV3 nedostaje");
		}

		if (
			this.konf.tmdbApiKeyV4 == undefined ||
			this.konf.tmdbApiKeyV4.trim() == ""
		) {
			throw new Error("tmdbApiKeyV4 nedostaje");
		}
	}
}
