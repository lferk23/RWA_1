import express, { Application } from "express";

import { __dirname } from "../zajednicko/esmPomocnik.js";
import { HtmlUpravitelj } from "./htmlUpravitelj.js";

import { Konfiguracija } from "../zajednicko/konfiguracija.js";
import path from "path";

export function pripremiStaticnePutanje(server: Application) {
	server.use("/js", express.static(__dirname() + "/jsk"));
	server.use(
		"/dokumentacija",
		express.static(path.resolve(process.cwd(), "dokumentacija"))
	);
	server.use("/static", express.static(path.resolve(process.cwd(), "static")));
	server.use("/slike", express.static(path.resolve(process.cwd(), "src/slike")));
}

export function pripremiPutanjeWebAplikacije(
	server: Application,
	konf: Konfiguracija,
	portRest: number
) {
	let htmlUpravitelj = new HtmlUpravitelj(portRest);
	server.get("/", htmlUpravitelj.pocetna.bind(htmlUpravitelj));
	server.get("/pocetna", htmlUpravitelj.pocetna.bind(htmlUpravitelj));
	server.get("/kolekcija", htmlUpravitelj.kolekcija.bind(htmlUpravitelj));
	server.get("/kolekcija.html", htmlUpravitelj.kolekcija.bind(htmlUpravitelj));
	server.get("/moje-kolekcije", htmlUpravitelj.mojeKolekcije.bind(htmlUpravitelj));
	server.get("/dokumentacija", htmlUpravitelj.dokumentacija.bind(htmlUpravitelj));
	server.get(
		"/filmoviPretrazivanje",
		htmlUpravitelj.filmoviPretrazivanje.bind(htmlUpravitelj)
	);
	server.get("/registracija", htmlUpravitelj.registracija.bind(htmlUpravitelj));
	server.post(
		"/registracija",
		htmlUpravitelj.registracija.bind(htmlUpravitelj)
	);
	server.get("/odjava", htmlUpravitelj.odjava.bind(htmlUpravitelj));
	server.get("/prijava", htmlUpravitelj.prijava.bind(htmlUpravitelj));
	server.post("/prijava", htmlUpravitelj.prijava.bind(htmlUpravitelj));
	server.get("/admin/kolekcije", htmlUpravitelj.adminKolekcije.bind(htmlUpravitelj));
	server.get("/admin/korisnici", htmlUpravitelj.adminKorisnici.bind(htmlUpravitelj));
}
