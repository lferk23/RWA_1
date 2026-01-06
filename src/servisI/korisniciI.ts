import { Session } from "express-session";

export interface KorisnikI {
	idKorisnik?: number;
	ime: string;
	prezime: string;
	adresa?: string | null;
	email: string;
	korime: string;
	lozinka: string | null;
	sol?: string;
	blokiran?: number;
	neuspjesne_prijave?: number;
	idTip_korisnika?: number;
}

export interface RWASession extends Session {
	korisnik: string | null;
	korime: string;
	idKorisnik: number | null;
	uloga: number | null;
}
