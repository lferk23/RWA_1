import { KorisnikI } from "../servisI/korisniciI.js";
import Baza from "../zajednicko/sqliteBaza.js";
import { kreirajSHA256, generirajSol } from "../zajednicko/kodovi.js";

export class KorisnikDAO {
	private baza: Baza;

	constructor() {
		this.baza = new Baza("podaci/RWA2025lferk23.sqlite");
		this.baza.spoji();
	}

	async dajObicne(): Promise<Array<KorisnikI>> {
		const sql = "SELECT * FROM Korisnik WHERE idTip_korisnika=1;";
		const podaci = (await this.baza.dajPodatke(sql, [])) as Array<KorisnikI>;
		const rezultat: KorisnikI[] = [];
		for (let p of podaci) {
			rezultat.push({
				idKorisnik: p["idKorisnik"] as number,
				ime: p["ime"],
				prezime: p["prezime"],
				adresa: p["adresa"] ?? null,
				korime: p["korime"],
				lozinka: p["lozinka"],
				sol: p["sol"] ?? "",
				email: p["email"],
				blokiran: p["blokiran"] as number,
				neuspjesne_prijave: p["neuspjesne_prijave"] as number,
				idTip_korisnika: p["idTip_korisnika"] as number,
			});
		}
		return rezultat;
	}

	async dajSveSaTipom(): Promise<
		Array<KorisnikI & { nazivTipa?: string | null }>
	> {
		const sql = `SELECT k.*, t.naziv as nazivTipa
		             FROM Korisnik k
		             LEFT JOIN Tip_korisnika t ON k.idTip_korisnika = t.idTip_korisnika;`;
		const podaci = (await this.baza.dajPodatke(sql, [])) as Array<any>;
		const lista: Array<KorisnikI & { nazivTipa?: string | null }> = [];
		for (const p of podaci) {
			lista.push({
				idKorisnik: p["idKorisnik"],
				ime: p["ime"],
				prezime: p["prezime"],
				adresa: p["adresa"],
				email: p["email"],
				korime: p["korime"],
				lozinka: p["lozinka"],
				sol: p["sol"] ?? "",
				blokiran: p["blokiran"],
				neuspjesne_prijave: p["neuspjesne_prijave"],
				idTip_korisnika: p["idTip_korisnika"],
				nazivTipa: p["nazivTipa"],
			});
		}
		return lista;
	}

	async postaviBlokiran(idKorisnik: number, blokiran: number) {
		const sql =
			"UPDATE Korisnik SET blokiran=?, neuspjesne_prijave = CASE WHEN ?=0 THEN 0 ELSE neuspjesne_prijave END WHERE idKorisnik=?;";
		return this.baza.ubaciAzurirajPodatke(sql, [blokiran, blokiran, idKorisnik]);
	}

	async postaviTip(idKorisnik: number, idTip: number) {
		const sql = "UPDATE Korisnik SET idTip_korisnika=? WHERE idKorisnik=?;";
		return this.baza.ubaciAzurirajPodatke(sql, [idTip, idKorisnik]);
	}

	async dajIdTipa(naziv: string): Promise<number | null> {
		const sql = "SELECT idTip_korisnika FROM Tip_korisnika WHERE naziv=? LIMIT 1;";
		const podaci = (await this.baza.dajPodatke(sql, [naziv])) as Array<any>;
		if (podaci.length === 1 && podaci[0] != undefined) {
			return podaci[0]["idTip_korisnika"] as number;
		}
		return null;
	}

	async dajPoId(idKorisnik: number): Promise<KorisnikI | null> {
		const sql = "SELECT * FROM Korisnik WHERE idKorisnik=?;";
		const podaci = (await this.baza.dajPodatke(sql, [
			idKorisnik,
		])) as Array<KorisnikI>;

		if (podaci.length === 1 && podaci[0] != undefined) {
			const p = podaci[0];
			const k: KorisnikI = {
				idKorisnik: p["idKorisnik"] as number,
				ime: p["ime"],
				prezime: p["prezime"],
				adresa: p["adresa"] ?? null,
				korime: p["korime"],
				lozinka: p["lozinka"],
				sol: p["sol"] ?? "",
				email: p["email"],
				blokiran: p["blokiran"] as number,
				neuspjesne_prijave: p["neuspjesne_prijave"] as number,
				idTip_korisnika: p["idTip_korisnika"] as number,
			};
			await this.osigurajHashLozinke(k);
			return k;
		}

		return null;
	}

	async dajSve(): Promise<Array<KorisnikI>> {
		let sql = "SELECT * FROM Korisnik;";
		var podaci = (await this.baza.dajPodatke(sql, [])) as Array<KorisnikI>;
		let rezultat = new Array<KorisnikI>();
		for (let p of podaci) {
			let k: KorisnikI = {
				idKorisnik: p["idKorisnik"] as number,
				ime: p["ime"],
				prezime: p["prezime"],
				adresa: p["adresa"] ?? null,
				korime: p["korime"],
				lozinka: p["lozinka"],
				sol: p["sol"] ?? "",
				email: p["email"],
				blokiran: p["blokiran"] as number,
				neuspjesne_prijave: p["neuspjesne_prijave"] as number,
				idTip_korisnika: p["idTip_korisnika"] as number,
			};
			this.osigurajHashLozinke(k);
			rezultat.push(k);
		}
		return rezultat;
	}

	async daj(korime: string): Promise<KorisnikI | null> {
		let sql = "SELECT * FROM Korisnik WHERE korime=?;";
		var podaci = (await this.baza.dajPodatke(sql, [
			korime,
		])) as Array<KorisnikI>;

		if (podaci.length == 1 && podaci[0] != undefined) {
			let p = podaci[0];
			let k: KorisnikI = {
				idKorisnik: p["idKorisnik"] as number,
				ime: p["ime"],
				prezime: p["prezime"],
				adresa: p["adresa"] ?? null,
				korime: p["korime"],
				lozinka: p["lozinka"],
				sol: p["sol"] ?? "",
				email: p["email"],
				blokiran: p["blokiran"] as number,
				neuspjesne_prijave: p["neuspjesne_prijave"] as number,
				idTip_korisnika: p["idTip_korisnika"] as number,
			};
			await this.osigurajHashLozinke(k);
			return k;
		}

		return null;
	}

	async dodaj(korisnik: KorisnikI) {
		const sql = `INSERT INTO Korisnik (ime, prezime, adresa, lozinka, sol, email, korime, blokiran, neuspjesne_prijave) VALUES (?,?,?,?,?,?,?,?,?)`;
		const podaci = [
			korisnik.ime,
			korisnik.prezime,
			korisnik.adresa ?? null,
			korisnik.lozinka,
			korisnik.sol ?? "",
			korisnik.email,
			korisnik.korime,
			korisnik.blokiran ?? 0,
			korisnik.neuspjesne_prijave ?? 0,
		];
		return this.baza.ubaciAzurirajPodatke(sql, podaci);
	}

	obrisi(korime: string) {
		let sql = "DELETE FROM Korisnik WHERE korime=?";
		this.baza.ubaciAzurirajPodatke(sql, [korime]);
		return true;
	}

	azuriraj(korime: string, korisnik: KorisnikI) {
		let sql = `UPDATE Korisnik SET ime=?, prezime=?, adresa=?, lozinka=?, email=?, blokiran=?, neuspjesne_prijave=? WHERE korime=?`;
		let podaci = [
			korisnik.ime,
			korisnik.prezime,
			korisnik.adresa ?? null,
			korisnik.lozinka,
			korisnik.email,
			korisnik.blokiran ?? 0,
			korisnik.neuspjesne_prijave ?? 0,
			korime,
		];
		this.baza.ubaciAzurirajPodatke(sql, podaci);
		return true;
	}

	async postaviLozinkuHash(korime: string, hash: string, sol?: string) {
		const sql =
			sol != null
				? `UPDATE Korisnik SET lozinka=?, sol=? WHERE korime=?`
				: `UPDATE Korisnik SET lozinka=? WHERE korime=?`;
		const podaci = sol != null ? [hash, sol, korime] : [hash, korime];
		await this.baza.ubaciAzurirajPodatke(sql, podaci);
	}

	async povecajNeuspjesne(korime: string) {
		const sql = `UPDATE Korisnik SET neuspjesne_prijave = neuspjesne_prijave + 1 WHERE korime=?`;
		await this.baza.ubaciAzurirajPodatke(sql, [korime]);
	}

	async postaviNeuspjesne(korime: string, vrijednost: number) {
		const sql = `UPDATE Korisnik SET neuspjesne_prijave = ? WHERE korime=?`;
		await this.baza.ubaciAzurirajPodatke(sql, [vrijednost, korime]);
	}

	async blokirajKorisnika(korime: string) {
		const sql = `UPDATE Korisnik SET blokiran=1, neuspjesne_prijave=3 WHERE korime=?`;
		await this.baza.ubaciAzurirajPodatke(sql, [korime]);
	}

	async resetirajNeuspjesne(korime: string) {
		const sql = `UPDATE Korisnik SET neuspjesne_prijave=0, blokiran=0 WHERE korime=?`;
		await this.baza.ubaciAzurirajPodatke(sql, [korime]);
	}

	private async osigurajHashLozinke(korisnik: KorisnikI) {
		if (!korisnik.lozinka) return;
		const jeHash = /^[a-f0-9]{64}$/i.test(korisnik.lozinka);
		if (!jeHash) {
			const sol = korisnik.sol ?? generirajSol();
			const noviHash = kreirajSHA256(korisnik.lozinka, sol);
			await this.postaviLozinkuHash(korisnik.korime, noviHash, sol);
			korisnik.lozinka = noviHash;
			korisnik.sol = sol;
		} else if (!korisnik.sol) {
			korisnik.sol = "moja sol";
		}
	}
}
