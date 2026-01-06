import Baza from "../zajednicko/sqliteBaza.js";
export class SadrzajDAO {
    baza;
    constructor() {
        this.baza = new Baza("podaci/RWA2025lferk23.sqlite");
        this.baza.spoji();
    }
    mapirajSadrzaj(podaci) {
        return {
            idSadrzaj: podaci["idSadrzaj"],
            idKolekcija: podaci["idKolekcija"],
            idKorisnik: podaci["idKorisnik"],
            naziv: podaci["naziv"],
            url: podaci["url"],
            izvor: podaci["izvor"],
            autor: podaci["autor"],
            datumDodavanja: podaci["datumDodavanja"],
            velicina: podaci["velicina"],
            tip: podaci["tip"],
            javno: podaci["javno"],
        };
    }
    async dajSveZaKolekciju(idKolekcija, samoJavno = false) {
        const uvjetJavno = samoJavno ? " AND s.javno = 1" : "";
        const sql = `SELECT s.idSadrzaj, s.naziv, s.url, s.izvor, s.autor, s.velicina, s.tip, s.javno, s.idKorisnik,
		                    s.datum_dodavanja as datumDodavanja, ks.idKolekcija
		             FROM Sadrzaj s
		             JOIN Kolekcija_sadrzaj ks ON ks.idSadrzaj = s.idSadrzaj
		             WHERE ks.idKolekcija = ?${uvjetJavno}
		             ORDER BY s.datum_dodavanja DESC;`;
        const podaci = (await this.baza.dajPodatke(sql, [idKolekcija]));
        const lista = [];
        for (const p of podaci) {
            lista.push(this.mapirajSadrzaj(p));
        }
        return lista;
    }
    async dajJavneZaKolekciju(idKolekcija) {
        return this.dajSveZaKolekciju(idKolekcija, true);
    }
    async daj(idSadrzaj) {
        const sql = `SELECT s.idSadrzaj, s.naziv, s.url, s.izvor, s.autor, s.velicina, s.tip, s.javno, s.idKorisnik,
		                    s.datum_dodavanja as datumDodavanja, ks.idKolekcija
		             FROM Sadrzaj s
		             LEFT JOIN Kolekcija_sadrzaj ks ON ks.idSadrzaj = s.idSadrzaj
		             WHERE s.idSadrzaj = ?
		             LIMIT 1;`;
        const podaci = (await this.baza.dajPodatke(sql, [idSadrzaj]));
        if (podaci.length === 1 && podaci[0] != undefined) {
            return this.mapirajSadrzaj(podaci[0]);
        }
        return null;
    }
    async dajZaKorisnikoveKolekcije(idKorisnik, iskljuciKolekciju) {
        const uvjet = iskljuciKolekciju ? "AND ks.idKolekcija<>?" : "";
        const sql = `SELECT s.idSadrzaj, s.naziv, s.url, s.izvor, s.autor, s.velicina, s.tip, s.javno, s.idKorisnik,
		                    s.datum_dodavanja as datumDodavanja, ks.idKolekcija, ks.idKolekcija as izKolekcije
		             FROM Sadrzaj s
		             JOIN Kolekcija_sadrzaj ks ON ks.idSadrzaj = s.idSadrzaj
		             JOIN Korisnik_kolekcija kk ON kk.idKolekcija = ks.idKolekcija
		             WHERE kk.idKorisnik=? ${uvjet};`;
        const parametri = iskljuciKolekciju
            ? [idKorisnik, iskljuciKolekciju]
            : [idKorisnik];
        const podaci = (await this.baza.dajPodatke(sql, parametri));
        const lista = [];
        for (const p of podaci) {
            const mapiran = this.mapirajSadrzaj(p);
            lista.push({ ...mapiran, izKolekcije: p["izKolekcije"] });
        }
        return lista;
    }
    async dodaj(sadrzaj) {
        const sql = `INSERT INTO Sadrzaj (naziv, url, izvor, autor, velicina, tip, javno, idKorisnik, datum_dodavanja)
		             VALUES (?,?,?,?,?,?,?,?,datetime('now'));`;
        const podaci = [
            sadrzaj.naziv,
            sadrzaj.url,
            sadrzaj.izvor,
            sadrzaj.autor ?? "Nepoznato",
            sadrzaj.velicina ?? 0,
            sadrzaj.tip ?? "slika",
            sadrzaj.javno ?? 0,
            sadrzaj.idKorisnik,
        ];
        const rezultat = await this.baza.ubaciAzurirajPodatke(sql, podaci);
        const novoId = rezultat?.lastID;
        if (sadrzaj.idKolekcija && novoId) {
            const sqlVeza = `INSERT INTO Kolekcija_sadrzaj (idKolekcija, idSadrzaj) VALUES (?,?);`;
            await this.baza.ubaciAzurirajPodatke(sqlVeza, [sadrzaj.idKolekcija, novoId]);
        }
        return { idSadrzaj: novoId };
    }
    async azuriraj(idSadrzaj, sadrzaj) {
        const sql = `UPDATE Sadrzaj SET naziv=?, autor=?, javno=?, tip=? WHERE idSadrzaj=?;`;
        const podaci = [
            sadrzaj.naziv ?? null,
            sadrzaj.autor ?? "Nepoznato",
            sadrzaj.javno ?? 0,
            sadrzaj.tip ?? "slika",
            idSadrzaj,
        ];
        return this.baza.ubaciAzurirajPodatke(sql, podaci);
    }
    async obrisi(idSadrzaj) {
        const sqlVeza = "DELETE FROM Kolekcija_sadrzaj WHERE idSadrzaj=?;";
        await this.baza.ubaciAzurirajPodatke(sqlVeza, [idSadrzaj]);
        const sql = "DELETE FROM Sadrzaj WHERE idSadrzaj=?;";
        return this.baza.ubaciAzurirajPodatke(sql, [idSadrzaj]);
    }
}
//# sourceMappingURL=sadrzajDAO.js.map