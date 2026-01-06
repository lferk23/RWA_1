import { __dirname } from "../zajednicko/esmPomocnik.js";
import ds from "fs/promises";
import { Request, Response } from "express";
import path from "path";

export class HtmlUpravitelj {
	private portRest: number;

	constructor(portRest: number) {
		this.portRest = portRest;
	}

	async pocetna(zahtjev: Request, odgovor: Response) {
		let pocetna = await this.ucitajStranicu("index");
		odgovor.cookie("portRest", this.portRest, { httpOnly: false });
		odgovor.send(pocetna);
	}

	async registracija(zahtjev: Request, odgovor: Response) {
		let stranica = await this.ucitajStranicu("registracija");
		odgovor.send(stranica);
	}

	async odjava(zahtjev: Request, odgovor: Response) {
		let stranica = await this.ucitajStranicu("odjava");
		odgovor.send(stranica);
	}

	async prijava(zahtjev: Request, odgovor: Response) {
		let stranica = await this.ucitajStranicu("prijava");
		odgovor.send(stranica);
	}

	async filmoviPretrazivanje(zahtjev: Request, odgovor: Response) {
		let stranica = await this.ucitajStranicu("filmoviPretrazivanje");
		odgovor.send(stranica);
	}

	async kolekcija(zahtjev: Request, odgovor: Response) {
		let stranica = await this.ucitajStranicu("kolekcija");
		odgovor.send(stranica);
	}

	async mojeKolekcije(zahtjev: Request, odgovor: Response) {
		let stranica = await this.ucitajStranicu("kolekcijeKorisnik");
		odgovor.send(stranica);
	}

	async adminKolekcije(zahtjev: Request, odgovor: Response) {
		let stranica = await this.ucitajStranicu("kolekcijeAdmin");
		odgovor.send(stranica);
	}

	async adminKorisnici(zahtjev: Request, odgovor: Response) {
		let stranica = await this.ucitajStranicu("korisniciAdmin");
		odgovor.send(stranica);
	}

	async dokumentacija(zahtjev: Request, odgovor: Response) {
		const stranica = await this.ucitajDokumentaciju();
		odgovor.send(stranica);
	}

	private async ucitajStranicu(nazivStranice: string) {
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

	private ucitajHTML(htmlStranica: string) {
		return ds.readFile(
			__dirname() + "/html/" + htmlStranica + ".html",
			"utf-8"
		);
	}

	private async ucitajDokumentaciju() {
		const [stranica, nav] = await Promise.all([
			ds.readFile(
				path.resolve(process.cwd(), "dokumentacija/dokumentacija.html"),
				"utf-8"
			),
			this.ucitajHTML("navigacija"),
		]);
		return stranica.replace("#navigacija#", nav);
	}
}
