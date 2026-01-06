import { Request, Response } from "express";
import { SadrzajDAO } from "./sadrzajDAO.js";
import { KolekcijaDAO } from "./kolekcijaDAO.js";
import { TMDBklijent } from "./klijentTMDB.js";
import { RWASession } from "../servisI/korisniciI.js";
import { SadrzajI } from "../servisI/sadrzajI.js";
import { KorisnikDAO } from "./korisnikDAO.js";
import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { IncomingForm } = require("/usr/lib/node_modules/formidable");

export class RestSadrzaj {
	private sdao: SadrzajDAO;
	private kdao: KolekcijaDAO;
	private korisnikDAO: KorisnikDAO;
	private tmdb: TMDBklijent;
	private tmdbImageBase = "https://image.tmdb.org/t/p/original";
	private slikeDir = path.resolve(process.cwd(), "src/slike");
	private porukaZabrane =
		"Pristup je dopušten samo prijavljenim korisnicima.";
	private maxNaziv = 150;
	private maxUrl = 500;
	private maxAutor = 100;

	constructor(tmdbApiKey: string) {
		this.sdao = new SadrzajDAO();
		this.kdao = new KolekcijaDAO();
		this.korisnikDAO = new KorisnikDAO();
		this.tmdb = new TMDBklijent(tmdbApiKey);
		fs.promises.mkdir(this.slikeDir, { recursive: true }).catch(() => {});
	}

	private dajIdKorisnikaIzSesije(zahtjev: Request): number | null {
		const sesija = zahtjev.session as RWASession;
		return sesija?.idKorisnik ?? null;
	}

	private async dohvatiKorisnikaIzBaze(idKorisnik: number) {
		return this.korisnikDAO.dajPoId(idKorisnik);
	}

	private async zahtijevajObicnogKorisnika(
		zahtjev: Request,
		odgovor: Response
	): Promise<number | null> {
		const sesija = zahtjev.session as RWASession;
		if (!sesija?.idKorisnik) {
			odgovor.status(401).json({ greska: this.porukaZabrane });
			return null;
		}

		const korisnik = await this.dohvatiKorisnikaIzBaze(sesija.idKorisnik);
		const dozvoljen =
			korisnik != null &&
			[1, 2, 3].includes(korisnik.idTip_korisnika ?? 0);
		if (!dozvoljen) {
			odgovor.status(403).json({ greska: this.porukaZabrane });
			return null;
		}

		return korisnik!.idKorisnik ?? null;
	}

	private procitajId(vrijednost: string | undefined) {
		const broj = parseInt(vrijednost ?? "");
		return Number.isNaN(broj) ? null : broj;
	}

	async getFilmSlike(zahtjev: Request, odgovor: Response) {
		odgovor.type("application/json");

		const idKorisnik = await this.zahtijevajObicnogKorisnika(
			zahtjev,
			odgovor
		);
		if (idKorisnik == null) {
			return;
		}

		const idFilmParam = zahtjev.params["id"] ?? "";
		const idFilm = parseInt(idFilmParam);
		if (Number.isNaN(idFilm)) {
			odgovor.status(417).json({ greska: "Neispravan identifikator filma" });
			return;
		}

		try {
			const slike = await this.tmdb.dohvatiSlikeFilma(idFilm);

			const slikeSPutemURL: Array<any> = [];
			for (const s of slike.posters) {
				slikeSPutemURL.push({
					tip: "poster",
					url: this.tmdbImageBase + s.file_path,
					sirovi: s,
				});
			}
			for (const s of slike.backdrops) {
				slikeSPutemURL.push({
					tip: "backdrop",
					url: this.tmdbImageBase + s.file_path,
					sirovi: s,
				});
			}

			odgovor.status(200).json(slikeSPutemURL);
		} catch (greska: any) {
			console.error(greska);
			odgovor.status(500).json({ greska: "Greška pri dohvatu slika iz TMDB-a" });
		}
	}

	async getSadrzajKolekcije(zahtjev: Request, odgovor: Response) {
		odgovor.type("application/json");

		const idKolekcija = this.procitajId(zahtjev.params["id"]);
		if (idKolekcija == null) {
			odgovor.status(417).json({ greska: "Neispravan identifikator kolekcije" });
			return;
		}

		const kolekcija = await this.kdao.daj(idKolekcija);
		if (kolekcija == null) {
			odgovor.status(404).json({ greska: "Kolekcija ne postoji" });
			return;
		}

		const idKorisnik = this.dajIdKorisnikaIzSesije(zahtjev);
		let korisnik = null;
		if (idKorisnik != null) {
			korisnik = await this.korisnikDAO.dajPoId(idKorisnik);
		}

		const jeModeratorAdmin = [2, 3].includes(korisnik?.idTip_korisnika ?? -1);
		const upravlja = idKorisnik
			? await this.kdao.korisnikUpravljaKolekcijom(idKorisnik, idKolekcija)
			: false;
		const imaPristup = jeModeratorAdmin || upravlja;

		if (kolekcija.javna == 0 && !imaPristup) {
			odgovor.status(403).json({ greska: "Zabranjen pristup" });
			return;
		}

		const samoJavno = kolekcija.javna == 1 && !imaPristup;
		const sadrzaji = await this.sdao.dajSveZaKolekciju(idKolekcija, samoJavno);
		const lista: Array<any> = [];
		for (const s of sadrzaji) {
			lista.push(this.pripremiSadrzajZaIzlaz(s));
		}
		odgovor.status(200).json(lista);
	}

	async getDostupniSadrzaji(zahtjev: Request, odgovor: Response) {
		odgovor.type("application/json");
		const idKorisnik = await this.zahtijevajObicnogKorisnika(
			zahtjev,
			odgovor
		);
		if (idKorisnik == null) return;

		const idKolekcijaParam = zahtjev.query["kolekcija"] ?? "";
		const idKolekcija = parseInt(idKolekcijaParam as string);
		const exclude = Number.isNaN(idKolekcija) ? undefined : idKolekcija;

		const dostupni = await this.sdao.dajZaKorisnikoveKolekcije(
			idKorisnik,
			exclude
		);
		const lista: Array<any> = [];
		for (const s of dostupni) {
			lista.push(this.pripremiSadrzajZaIzlaz(s as any));
		}
		odgovor.status(200).json(lista);
	}

	async postTMDBSlika(zahtjev: Request, odgovor: Response) {
		odgovor.type("application/json");

		const idKorisnik = await this.zahtijevajObicnogKorisnika(
			zahtjev,
			odgovor
		);
		if (idKorisnik == null) {
			return;
		}

		const { idKolekcija, url, naziv, javno } = zahtjev.body ?? {};
		const provjera = this.provjeriTMDBUlaz(idKolekcija, url, naziv);
		if (provjera) {
			odgovor.status(417).json({ greska: provjera });
			return;
		}

		const idK = parseInt(idKolekcija);
		const kolekcija = await this.kdao.daj(idK);
		if (kolekcija == null) {
			odgovor.status(404).json({ greska: "Kolekcija ne postoji" });
			return;
		}

		const smije = await this.kdao.korisnikUpravljaKolekcijom(idKorisnik, idK);
		if (!smije) {
			odgovor.status(403).json({ greska: "Možete dodavati samo u svoje kolekcije" });
			return;
		}

		const noviSadrzaj: SadrzajI & { idKorisnik: number } = {
			idKolekcija: idK,
			naziv: naziv ?? "TMDB slika",
			url: url,
			izvor: "tmdb",
			autor: "TMDB",
			velicina: 0,
			tip: "slika",
			javno: javno ? 1 : 0,
			idKorisnik: idKorisnik,
		};

		try {
			await this.sdao.dodaj(noviSadrzaj);
			odgovor.status(201).json({ status: "uspjeh" });
		} catch (greska: any) {
			console.error(greska);
			odgovor.status(500).json({ greska: "Greška pri spremanju sadržaja" });
		}
	}

	async postUploadSlika(zahtjev: Request, odgovor: Response) {
		odgovor.type("application/json");

		const idKorisnik = await this.zahtijevajObicnogKorisnika(
			zahtjev,
			odgovor
		);
		if (idKorisnik == null) {
			return;
		}

		const form = new IncomingForm({
			uploadDir: this.slikeDir,
			keepExtensions: true,
			maxFileSize: 5 * 1024 * 1024,
			filter: (part: any) => {
				return part.mimetype?.startsWith("image/") ?? false;
			}
		});

		form.parse(zahtjev, async (err: any, fields: any, files: any) => {
			if (err) {
				console.error(err);
				odgovor.status(500).json({ greska: "Greška pri uploadu datoteke" });
				return;
			}

			const slika = this.dohvatiDatoteku(files["slika"]);
			if (!slika) {
				odgovor.status(417).json({ greska: "Nedostaje slika" });
				return;
			}

			const ulaz = this.procitajPoljaUpload(fields);

			if (!ulaz.idKolekcijaRaw) {
				odgovor.status(417).json({ greska: "Nedostaje idKolekcija" });
				return;
			}

			const idKolekcija = parseInt(ulaz.idKolekcijaRaw);
			const kolekcija = await this.kdao.daj(idKolekcija);
			if (kolekcija == null) {
				await this.obrisiDatoteku(slika.filepath);
				odgovor.status(404).json({ greska: "Kolekcija ne postoji" });
				return;
			}

			const smije = await this.kdao.korisnikUpravljaKolekcijom(idKorisnik, idKolekcija);
			if (!smije) {
				await this.obrisiDatoteku(slika.filepath);
				odgovor.status(403).json({ greska: "Možete dodavati samo u svoje kolekcije" });
				return;
			}

			const greskaMeta = this.provjeriMetaUpload(ulaz);
			if (greskaMeta) {
				await this.obrisiDatoteku(slika.filepath);
				odgovor.status(417).json({ greska: greskaMeta });
				return;
			}

			try {
				const noviSadrzaj = await this.spremiUploadanuSliku(
					slika,
					ulaz,
					idKolekcija,
					idKorisnik
				);
				odgovor.status(201).json({ status: "uspjeh", url: noviSadrzaj.url });
			} catch (greska: any) {
				console.error(greska);
				odgovor.status(500).json({ greska: "Greška pri spremanju sadržaja" });
			}
		});
	}

	async putSadrzaj(zahtjev: Request, odgovor: Response) {
		odgovor.type("application/json");

		const idKorisnik = await this.zahtijevajObicnogKorisnika(
			zahtjev,
			odgovor
		);
		if (idKorisnik == null) {
			return;
		}

		const idParam = zahtjev.params["id"] ?? "";
		const idSadrzaj = parseInt(idParam);
		if (Number.isNaN(idSadrzaj)) {
			odgovor.status(417).json({ greska: "Neispravan identifikator sadržaja" });
			return;
		}

		const sadrzaj = await this.sdao.daj(idSadrzaj);
		if (sadrzaj == null) {
			odgovor.status(404).json({ greska: "Sadržaj ne postoji" });
			return;
		}
		if (sadrzaj.idKolekcija == null) {
			odgovor
				.status(404)
				.json({ greska: "Sadržaj nije povezan s kolekcijom" });
			return;
		}

		const idKol = sadrzaj.idKolekcija as number;
		const smije = await this.kdao.korisnikUpravljaKolekcijom(
			idKorisnik,
			idKol
		);
		if (!smije) {
			odgovor
				.status(403)
				.json({ greska: "Možete ažurirati samo sadržaj u svojim kolekcijama" });
			return;
		}

		const { naziv, autor, javno, tip } = zahtjev.body ?? {};
		const greska = this.provjeriMetaUpload({ naziv, autor });
		if (greska) {
			odgovor.status(417).json({ greska: greska });
			return;
		}

		await this.sdao.azuriraj(idSadrzaj, {
			...sadrzaj,
			naziv: naziv ?? sadrzaj.naziv,
			autor: autor ?? sadrzaj.autor,
			javno: javno !== undefined ? (javno ? 1 : 0) : sadrzaj.javno,
			tip: tip ?? sadrzaj.tip ?? "slika",
		});

		odgovor.status(201).json({ status: "uspjeh" });
	}

	async deleteSadrzaj(zahtjev: Request, odgovor: Response) {
		odgovor.type("application/json");

		const idKorisnik = await this.zahtijevajObicnogKorisnika(
			zahtjev,
			odgovor
		);
		if (idKorisnik == null) {
			return;
		}

		const idParam = zahtjev.params["id"] ?? "";
		const idSadrzaj = parseInt(idParam);
		if (Number.isNaN(idSadrzaj)) {
			odgovor.status(417).json({ greska: "Neispravan identifikator sadržaja" });
			return;
		}

		const sadrzaj = await this.sdao.daj(idSadrzaj);
		if (sadrzaj == null) {
			odgovor.status(404).json({ greska: "Sadržaj ne postoji" });
			return;
		}

		const idKol = sadrzaj.idKolekcija as number;
		const smije = await this.kdao.korisnikUpravljaKolekcijom(
			idKorisnik,
			idKol
		);
		if (!smije) {
			odgovor.status(403).json({ greska: "Možete obrisati samo sadržaj u svojim kolekcijama" });
			return;
		}

		if (sadrzaj.izvor === "upload" && sadrzaj.url) {
			try {
				const lokalnaPutanja = path.resolve(
					process.cwd(),
					sadrzaj.url.startsWith("/") ? sadrzaj.url.slice(1) : sadrzaj.url
				);
				if (fs.existsSync(lokalnaPutanja)) fs.unlinkSync(lokalnaPutanja);
			} catch (err) {
				console.error("Greška pri brisanju datoteke:", err);
			}
		}

		await this.sdao.obrisi(idSadrzaj);
		odgovor.status(201).json({ status: "uspjeh" });
	}

	private pripremiSadrzajZaIzlaz(sadrzaj: SadrzajI) {
		let slikaUrl = "";

		if (sadrzaj.izvor === "tmdb") {
			if (sadrzaj.url.startsWith("http")) {
				slikaUrl = sadrzaj.url;
			} else {
				slikaUrl = this.tmdbImageBase + sadrzaj.url;
			}
		} else if (sadrzaj.izvor === "upload") {
			slikaUrl = sadrzaj.url.startsWith("/")
				? sadrzaj.url
				: "/" + sadrzaj.url;
		}

		return { ...sadrzaj, slikaUrl };
	}

	async duplicirajSadrzaj(zahtjev: Request, odgovor: Response) {
		odgovor.type("application/json");
		const idKorisnik = await this.zahtijevajObicnogKorisnika(
			zahtjev,
			odgovor
		);
		if (idKorisnik == null) return;

		const { idSadrzaj, idKolekcija } = zahtjev.body ?? {};
		if (idSadrzaj == null || idKolekcija == null) {
			odgovor
				.status(417)
				.json({ greska: "Nedostaje idSadrzaj ili idKolekcija" });
			return;
		}
		const idS = parseInt(idSadrzaj);
		const idK = parseInt(idKolekcija);
		if (Number.isNaN(idS) || Number.isNaN(idK)) {
			odgovor.status(417).json({ greska: "Neispravni identifikatori" });
			return;
		}

		const original = await this.sdao.daj(idS);
		if (original == null) {
			odgovor.status(404).json({ greska: "Sadržaj ne postoji" });
			return;
		}

		if (original.idKolekcija == null) {
			odgovor
				.status(404)
				.json({ greska: "Sadržaj nije povezan s kolekcijom" });
			return;
		}

		const idKol = original.idKolekcija as number;
		const smijeIzvor = await this.kdao.korisnikUpravljaKolekcijom(
			idKorisnik,
			idKol
		);
		if (!smijeIzvor) {
			odgovor
				.status(403)
				.json({ greska: "Nemate prava na izvorni sadržaj" });
			return;
		}
		const smijeCilj = await this.kdao.korisnikUpravljaKolekcijom(
			idKorisnik,
			idK
		);
		if (!smijeCilj) {
			odgovor
				.status(403)
				.json({ greska: "Nemate prava na ciljnu kolekciju" });
			return;
		}

		const kopija: SadrzajI = {
			idKolekcija: idK,
			naziv: original.naziv,
			url: original.url,
			izvor: original.izvor as any,
			autor: original.autor ?? "Nepoznato",
			velicina: original.velicina ?? 0,
			tip: original.tip ?? "slika",
			javno: original.javno ?? 0,
		};

		await this.sdao.dodaj({ ...kopija, idKorisnik: idKorisnik });
		odgovor.status(201).json({ status: "kopirano" });
	}

	private dohvatiDatoteku(polje: any) {
		if (Array.isArray(polje)) return polje[0];
		return polje;
	}

	private procitajPoljaUpload(fields: any) {
		const procitaj = (kljuc: string) => {
			const vrijednost = Array.isArray(fields[kljuc]) ? fields[kljuc][0] : fields[kljuc];
			return vrijednost as string | undefined;
		};
		return {
			idKolekcijaRaw: procitaj("idKolekcija"),
			naziv: procitaj("naziv"),
			autor: procitaj("autor"),
			javno: procitaj("javno"),
		};
	}

	private provjeriMetaUpload(ulaz: {
		naziv?: string | undefined;
		autor?: string | undefined;
	}) {
		if (ulaz.naziv && ulaz.naziv.length > this.maxNaziv) {
			return "Naziv je predug";
		}
		if (ulaz.autor && ulaz.autor.length > this.maxAutor) {
			return "Autor je predug";
		}
		return null;
	}

	private provjeriTMDBUlaz(
		idKolekcija: any,
		url: any,
		naziv: any
	) {
		if (idKolekcija == null || url == null) {
			return "Nedostaje idKolekcija ili url";
		}
		if (typeof url !== "string" || url.length > this.maxUrl || !/^https?:\/\//.test(url)) {
			return "Neispravan URL slike";
		}
		if (naziv && typeof naziv === "string" && naziv.length > this.maxNaziv) {
			return "Naziv je predug";
		}
		return null;
	}

	private async spremiUploadanuSliku(
		slika: any,
		ulaz: {
			naziv?: string | undefined;
			autor?: string | undefined;
			javno?: string | boolean | undefined;
		},
		idKolekcija: number,
		idKorisnik: number
	) {
		const ext = path.extname(slika.originalFilename ?? ".jpg");
		const novoIme = `${Date.now()}_${Math.random().toString(36).substring(7)}${ext}`;
		const novaPutanja = path.join(this.slikeDir, novoIme);
		await fs.promises.rename(slika.filepath, novaPutanja);
		const velicina =
			typeof slika.size === "number" && !Number.isNaN(slika.size)
				? slika.size
				: 0;

		const noviSadrzaj: SadrzajI & { idKorisnik: number } = {
			idKolekcija: idKolekcija,
			naziv: ulaz.naziv ?? slika.originalFilename ?? "Slika",
			url: path.posix.join("/slike", novoIme),
			izvor: "upload",
			autor: ulaz.autor ?? "Nepoznato",
			velicina: velicina,
			tip: "slika",
			javno:
				ulaz.javno === "1" ||
				ulaz.javno === "true" ||
				(ulaz.javno as unknown) === true
					? 1
					: 0,
			idKorisnik: idKorisnik,
		};
		await this.sdao.dodaj(noviSadrzaj);
		return noviSadrzaj;
	}

	private async obrisiDatoteku(putanja: string) {
		try {
			await fs.promises.unlink(putanja);
		} catch (e) {
			console.error("Greška pri brisanju datoteke:", e);
		}
	}
}
