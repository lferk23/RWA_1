import { KolekcijaI } from "../servisI/kolekcijaI.js";
import Baza from "../zajednicko/sqliteBaza.js";

export class KolekcijaDAO {
	private baza: Baza;

	constructor() {
		this.baza = new Baza("podaci/RWA2025lferk23.sqlite");
		this.baza.spoji();
	}

	private mapirajKolekciju(podaci: any): KolekcijaI {
		return {
			idKolekcija: podaci["idKolekcija"],
			naziv: podaci["naziv"],
			opis: podaci["opis"],
			javna: podaci["javna"],
			datumKreiranja: podaci["datum_kreiranja"],
			istaknuta_slika: podaci["istaknuta_slika"],
		};
	}

	async dajJavne(): Promise<Array<KolekcijaI>> {
		const sql =
			"SELECT idKolekcija,naziv,opis,javna,datum_kreiranja,istaknuta_slika FROM Kolekcija WHERE javna='1';";
		const podaci = (await this.baza.dajPodatke(sql, [])) as Array<any>;
		const lista: Array<KolekcijaI> = [];
		for (const p of podaci) {
			lista.push(this.mapirajKolekciju(p));
		}
		return lista;
	}

	async dajSve(): Promise<Array<KolekcijaI>> {
		const sql =
			"SELECT idKolekcija,naziv,opis,javna,datum_kreiranja,istaknuta_slika FROM Kolekcija;";
		const podaci = (await this.baza.dajPodatke(sql, [])) as Array<any>;
		const lista: Array<KolekcijaI> = [];
		for (const p of podaci) {
			lista.push(this.mapirajKolekciju(p));
		}
		return lista;
	}

	async dajZaKorisnika(idKorisnik: number): Promise<Array<KolekcijaI>> {
		const sql = `SELECT k.idKolekcija, k.naziv, k.opis, k.javna, k.datum_kreiranja, k.istaknuta_slika
		             FROM Kolekcija k
		             JOIN Korisnik_kolekcija kk ON k.idKolekcija = kk.idKolekcija
		             WHERE kk.idKorisnik = ?;`;
		const podaci = (await this.baza.dajPodatke(sql, [
			idKorisnik,
		])) as Array<any>;
		const lista: Array<KolekcijaI> = [];
		for (const p of podaci) {
			lista.push(this.mapirajKolekciju(p));
		}
		return lista;
	}

	async daj(idKolekcija: number): Promise<KolekcijaI | null> {
		const sql =
			"SELECT idKolekcija,naziv,opis,javna,datum_kreiranja,istaknuta_slika FROM Kolekcija WHERE idKolekcija=?;";
		const podaci = (await this.baza.dajPodatke(sql, [
			idKolekcija,
		])) as Array<any>;

		if (podaci.length === 1 && podaci[0] != undefined) {
			return this.mapirajKolekciju(podaci[0]);
		}

		return null;
	}

	async dodaj(kolekcija: KolekcijaI, idKorisnik?: number) {
		const sql = `INSERT INTO Kolekcija (naziv, opis, javna, istaknuta_slika, datum_kreiranja) VALUES (?,?,?,?,datetime('now'));`;
		const podaci = [
			kolekcija.naziv,
			kolekcija.opis ?? null,
			kolekcija.javna ?? 0,
			kolekcija.istaknuta_slika ?? null,
		];

		const rezultat = await this.baza.ubaciAzurirajPodatke(sql, podaci);
		const novoId = rezultat?.lastID as number | undefined;

		if (idKorisnik != null && novoId != null) {
			const sqlVeza =
				"INSERT INTO Korisnik_kolekcija (idKorisnik, idKolekcija) VALUES (?,?);";
			await this.baza.ubaciAzurirajPodatke(sqlVeza, [idKorisnik, novoId]);
		}

		return { idKolekcija: novoId };
	}

	async azuriraj(idKolekcija: number, kolekcija: KolekcijaI) {
		const sql =
			"UPDATE Kolekcija SET naziv=?, opis=?, javna=?, istaknuta_slika=? WHERE idKolekcija=?;";
		const podaci = [
			kolekcija.naziv,
			kolekcija.opis ?? null,
			kolekcija.javna ?? 0,
			kolekcija.istaknuta_slika ?? null,
			idKolekcija,
		];
		return this.baza.ubaciAzurirajPodatke(sql, podaci);
	}

	async postaviIstaknutuSliku(idKolekcija: number, slikaUrl: string | null) {
		const sql = "UPDATE Kolekcija SET istaknuta_slika=? WHERE idKolekcija=?;";
		return this.baza.ubaciAzurirajPodatke(sql, [slikaUrl ?? null, idKolekcija]);
	}

	async obrisi(idKolekcija: number) {
		const sql = "DELETE FROM Kolekcija WHERE idKolekcija=?;";
		return this.baza.ubaciAzurirajPodatke(sql, [idKolekcija]);
	}

	async korisnikUpravljaKolekcijom(
		idKorisnik: number,
		idKolekcija: number
	): Promise<boolean> {
		const sql =
			"SELECT 1 FROM Korisnik_kolekcija WHERE idKorisnik=? AND idKolekcija=? LIMIT 1;";
		const podaci = (await this.baza.dajPodatke(sql, [
			idKorisnik,
			idKolekcija,
		])) as Array<any>;
		return podaci.length > 0;
	}

	async dajKorisnikeKolekcije(
		idKolekcija: number
	): Promise<Array<{ idKorisnik: number; korime: string; ime: string; prezime: string }>> {
		const sql = `SELECT k.idKorisnik, k.korime, k.ime, k.prezime
		             FROM Korisnik k
		             JOIN Korisnik_kolekcija kk ON k.idKorisnik = kk.idKorisnik
		             WHERE kk.idKolekcija=?;`;
		const podaci = (await this.baza.dajPodatke(sql, [
			idKolekcija,
		])) as Array<any>;
		const lista: Array<{ idKorisnik: number; korime: string; ime: string; prezime: string }> = [];
		for (const p of podaci) {
			lista.push({
				idKorisnik: p["idKorisnik"],
				korime: p["korime"],
				ime: p["ime"],
				prezime: p["prezime"],
			});
		}
		return lista;
	}

	async dodajKorisnikaUKolekciju(idKorisnik: number, idKolekcija: number) {
		const sql =
			"INSERT OR IGNORE INTO Korisnik_kolekcija (idKorisnik, idKolekcija) VALUES (?,?);";
		return this.baza.ubaciAzurirajPodatke(sql, [idKorisnik, idKolekcija]);
	}

	async ukloniKorisnikaIzKolekcije(idKorisnik: number, idKolekcija: number) {
		const sql =
			"DELETE FROM Korisnik_kolekcija WHERE idKorisnik=? AND idKolekcija=?;";
		return this.baza.ubaciAzurirajPodatke(sql, [idKorisnik, idKolekcija]);
	}
}
