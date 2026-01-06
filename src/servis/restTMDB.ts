import { FilmoviTmdbI } from "../servisI/tmdbI.js";
import { Request, Response } from "express";
import { TMDBklijent } from "./klijentTMDB.js";
import { RWASession } from "../servisI/korisniciI.js";
import { KorisnikDAO } from "./korisnikDAO.js";

export class RestTMDB {
	private tmdbKlijent: TMDBklijent;
	private korisnikDAO: KorisnikDAO;
	private porukaZabrane = "Pristup je dopušten samo prijavljenim korisnicima.";

	constructor(api_kljuc: string) {
		this.tmdbKlijent = new TMDBklijent(api_kljuc);
		this.korisnikDAO = new KorisnikDAO();
	}

	private async zahtijevajObicnogKorisnika(
		zahtjev: Request,
		odgovor: Response
	): Promise<boolean> {
		const sesija = zahtjev.session as RWASession;
		if (!sesija?.idKorisnik) {
			odgovor.status(401).json({ greska: this.porukaZabrane });
			return false;
		}
		const korisnik = await this.korisnikDAO.dajPoId(sesija.idKorisnik);
		if (
			korisnik == null ||
			![1, 2, 3].includes(korisnik.idTip_korisnika ?? 0)
		) {
			odgovor.status(403).json({
				greska: this.porukaZabrane,
			});
			return false;
		}
		return true;
	}

	getFilmovi(zahtjev: Request, odgovor: Response) {
		console.log(this);
		odgovor.type("application/json");
		this.zahtijevajObicnogKorisnika(zahtjev, odgovor).then((smije) => {
			if (!smije) return;

			let stranica = zahtjev.query["stranica"];
			let trazi = zahtjev.query["trazi"];

			if (
				stranica == null ||
				trazi == null ||
				typeof stranica != "string" ||
				typeof trazi != "string"
			) {
				odgovor.status(417);
				odgovor.send({ greska: "neocekivani podaci" });
				return;
			}
			const stranicaBroj = parseInt(stranica, 10);
			const traziCisto = trazi.trim();
			if (Number.isNaN(stranicaBroj) || stranicaBroj < 1) {
				odgovor.status(417).json({ greska: "Neispravna stranica" });
				return;
			}
			if (traziCisto === "" || traziCisto.length > 100) {
				odgovor.status(417).json({ greska: "Neispravan pojam pretrage" });
				return;
			}

			this.tmdbKlijent
				.pretraziFilmovePoNazivu(traziCisto, stranicaBroj)
				.then((filmovi: FilmoviTmdbI) => {
					odgovor.send(filmovi);
				})
				.catch((greska) => {
					odgovor.json(greska);
				});
		});
	}
}
