import { RestKorisnik } from "./restKorisnik.js";
import { RestTMDB } from "./restTMDB.js";
import { Konfiguracija } from "../zajednicko/konfiguracija.js";
import { Application } from "express";
import { RestKolekcija } from "./restKolekcija.js";
import { RestSadrzaj } from "./restSadrzaj.js";

export function pripremiPutanjeResursTMDB(
	server: Application,
	konf: Konfiguracija
) {
	let restTMDB = new RestTMDB(konf.dajKonf()["tmdbApiKeyV3"]);
	server.get("/api/tmdb/filmovi", restTMDB.getFilmovi.bind(restTMDB));
}

export function pripremiPutanjeResursKorisnika(
	server: Application,
	konf: Konfiguracija
) {
	let restKorisnik = new RestKorisnik();
	server.post("/api/korisnici", restKorisnik.postKorisnici.bind(restKorisnik));

	server.post(
		"/api/korisnici/odjava",
		restKorisnik.postOdjava.bind(restKorisnik)
	);
	server.post(
		"/api/korisnici/:korime/prijava",
		restKorisnik.getKorisnikPrijava.bind(restKorisnik)
	);

	server.get(
		"/api/korisnici/:korime",
		restKorisnik.getKorisnik.bind(restKorisnik)
	);

	server.get(
		"/api/admin/korisnici",
		restKorisnik.getAdminKorisnici.bind(restKorisnik)
	);
	server.put(
		"/api/admin/korisnici/:id/blokiraj",
		restKorisnik.blokiraj.bind(restKorisnik)
	);
	server.put(
		"/api/admin/korisnici/:id/odblokiraj",
		restKorisnik.odblokiraj.bind(restKorisnik)
	);
	server.put(
		"/api/admin/korisnici/:id/uloga",
		restKorisnik.promijeniUlogu.bind(restKorisnik)
	);
	server.get("/api/status", restKorisnik.status.bind(restKorisnik));
}

export function pripremiPutanjeResursKolekcija(server: Application) {
	const restKolekcija = new RestKolekcija();

	server.get(
		"/api/kolekcije/javne",
		restKolekcija.getJavneKolekcije.bind(restKolekcija)
	);
	server.get(
		"/api/kolekcije/moje",
		restKolekcija.getMojeKolekcije.bind(restKolekcija)
	);
	server.get(
		"/api/kolekcije/:id",
		restKolekcija.getKolekcija.bind(restKolekcija)
	);
	server.post(
		"/api/kolekcije",
		restKolekcija.postKolekcije.bind(restKolekcija)
	);
	server.put(
		"/api/kolekcije/:id",
		restKolekcija.putKolekcija.bind(restKolekcija)
	);
	server.delete(
		"/api/kolekcije/:id",
		restKolekcija.deleteKolekcija.bind(restKolekcija)
	);

	server.get(
		"/api/admin/kolekcije",
		restKolekcija.getSveKolekcijeAdmin.bind(restKolekcija)
	);
	server.post(
		"/api/admin/kolekcije",
		restKolekcija.postKolekcijaAdmin.bind(restKolekcija)
	);
	server.get(
		"/api/admin/kolekcije/:id/korisnici",
		restKolekcija.getKorisniciZaDodjelu.bind(restKolekcija)
	);
	server.post(
		"/api/admin/kolekcije/:id/korisnici",
		restKolekcija.postKorisnikUKolekciju.bind(restKolekcija)
	);
	server.delete(
		"/api/admin/kolekcije/:id/korisnici/:idKorisnik",
		restKolekcija.deleteKorisnikIzKolekcije.bind(restKolekcija)
	);
}

export function pripremiPutanjeResursSadrzaj(
	server: Application,
	konf: Konfiguracija
) {
	const restSadrzaj = new RestSadrzaj(konf.dajKonf()["tmdbApiKeyV3"]);

	server.get(
		"/api/tmdb/filmovi/:id/slike",
		restSadrzaj.getFilmSlike.bind(restSadrzaj)
	);

	server.get(
		"/api/kolekcije/:id/sadrzaj",
		restSadrzaj.getSadrzajKolekcije.bind(restSadrzaj)
	);

	server.post("/api/sadrzaj/tmdb", restSadrzaj.postTMDBSlika.bind(restSadrzaj));

	server.post(
		"/api/sadrzaj/upload",
		restSadrzaj.postUploadSlika.bind(restSadrzaj)
	);

	server.get(
		"/api/sadrzaj/dostupni",
		restSadrzaj.getDostupniSadrzaji.bind(restSadrzaj)
	);
	server.post(
		"/api/sadrzaj/dupliciraj",
		restSadrzaj.duplicirajSadrzaj.bind(restSadrzaj)
	);

	server.put("/api/sadrzaj/:id", restSadrzaj.putSadrzaj.bind(restSadrzaj));

	server.delete(
		"/api/sadrzaj/:id",
		restSadrzaj.deleteSadrzaj.bind(restSadrzaj)
	);
}
