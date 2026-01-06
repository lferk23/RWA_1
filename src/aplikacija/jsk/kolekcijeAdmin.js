let base = "http://" + window.location.hostname + ":" + citajRestPortIzKolacica();
let kolekcije = [];
let obicni = [];
let dodijeljeni = [];

window.addEventListener("load", async () => {
	await ucitajKolekcije();
	postaviFormuNova();
	document.getElementById("odabirKolekcija")?.addEventListener("change", () => {
		ucitajKorisnikeZaKolekciju();
	});
});

function postaviFormuNova() {
	const forma = document.getElementById("formaNovaKolekcija");
	if (!forma) return;
	forma.addEventListener("submit", async (e) => {
		e.preventDefault();
		const naziv = forma.elements["naziv"].value;
		const opis = forma.elements["opis"].value;
		const istaknuta_slika = forma.elements["istaknuta_slika"].value;
		const javna = document.getElementById("novaJavna").checked;
		const odg = await fetch(base + "/api/admin/kolekcije", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ naziv, opis, javna, istaknuta_slika }),
		});
		if (odg.status === 201) {
			forma.reset();
			prikaziPoruku("Kolekcija kreirana.", "success");
			await ucitajKolekcije();
		} else {
			const g = await odg.json().catch(() => ({}));
			prikaziPoruku(g.greska ?? "Greška pri kreiranju", "danger");
		}
	});
}

async function ucitajKolekcije() {
	try {
		const odg = await fetch(base + "/api/admin/kolekcije");
		if (odg.status !== 200) {
			prikaziPoruku("Nemate dopuštenje ili niste prijavljeni.", "warning");
			return;
		}
		kolekcije = await odg.json();
		const sel = document.getElementById("odabirKolekcija");
		if (sel) {
			let opcije = "";
			for (const k of kolekcije) {
				opcije += `<option value="${k.idKolekcija}">${k.naziv ?? "Kolekcija " + k.idKolekcija}</option>`;
			}
			sel.innerHTML = opcije;
		}
		await ucitajKorisnikeZaKolekciju();
	} catch (e) {
		console.error(e);
		prikaziPoruku("Greška pri učitavanju kolekcija.", "danger");
	}
}

async function ucitajKorisnikeZaKolekciju() {
	const sel = document.getElementById("odabirKolekcija");
	if (!sel || sel.value === "") return;
	try {
		const odg = await fetch(base + "/api/admin/kolekcije/" + sel.value + "/korisnici");
		if (odg.status !== 200) {
			prikaziPoruku("Greška ili nedozvoljen pristup.", "warning");
			return;
		}
		const data = await odg.json();
		obicni = data.obicni ?? [];
		dodijeljeni = data.dodijeljeni ?? [];
		popuniListe();
	} catch (e) {
		console.error(e);
		prikaziPoruku("Greška pri dohvaćanju korisnika.", "danger");
	}
}

function popuniListe() {
	const ulObicni = document.getElementById("listaObicni");
	const ulDodijeljeni = document.getElementById("listaDodijeljeni");
	if (!ulObicni || !ulDodijeljeni) return;

	ulObicni.innerHTML = "";
	for (let k of obicni) {
		const li = document.createElement("li");
		li.className =
			"list-group-item d-flex justify-content-between align-items-center";
		li.innerHTML = `${k.korime} (${k.ime} ${k.prezime})`;
		const btn = document.createElement("button");
		btn.className = "btn btn-sm btn-outline-primary";
		btn.textContent = "Dodaj";
		btn.addEventListener("click", () => dodajUKolekciju(k.idKorisnik));
		li.appendChild(btn);
		ulObicni.appendChild(li);
	}

	ulDodijeljeni.innerHTML = "";
	for (let k of dodijeljeni) {
		const li = document.createElement("li");
		li.className =
			"list-group-item d-flex justify-content-between align-items-center";
		li.innerHTML = `${k.korime} (${k.ime} ${k.prezime})`;
		const btn = document.createElement("button");
		btn.className = "btn btn-sm btn-outline-danger";
		btn.textContent = "Ukloni";
		btn.addEventListener("click", () => makniIzKolekcije(k.idKorisnik));
		li.appendChild(btn);
		ulDodijeljeni.appendChild(li);
	}
}

async function dodajUKolekciju(idKorisnik) {
	const sel = document.getElementById("odabirKolekcija");
	if (!sel) return;
	try {
		const odg = await fetch(base + "/api/admin/kolekcije/" + sel.value + "/korisnici", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ idKorisnik }),
		});
		if (odg.status === 201) {
			prikaziPoruku("Korisnik dodan.", "success");
			await ucitajKorisnikeZaKolekciju();
		} else {
			const g = await odg.json().catch(() => ({}));
			prikaziPoruku(g.greska ?? "Greška pri dodavanju.", "danger");
		}
	} catch (e) {
		console.error(e);
		prikaziPoruku("Greška pri dodavanju.", "danger");
	}
}

async function makniIzKolekcije(idKorisnik) {
	const sel = document.getElementById("odabirKolekcija");
	if (!sel) return;
	try {
		const odg = await fetch(
			base + "/api/admin/kolekcije/" + sel.value + "/korisnici/" + idKorisnik,
			{ method: "DELETE" }
		);
		if (odg.status === 201) {
			prikaziPoruku("Korisnik uklonjen.", "success");
			await ucitajKorisnikeZaKolekciju();
		} else {
			const g = await odg.json().catch(() => ({}));
			prikaziPoruku(g.greska ?? "Greška pri uklanjanju.", "danger");
		}
	} catch (e) {
		console.error(e);
		prikaziPoruku("Greška pri uklanjanju.", "danger");
	}
}

function prikaziPoruku(tekst, tip) {
	const el = document.getElementById("poruka");
	if (!el) return;
	el.className = `alert alert-${tip}`;
	el.textContent = tekst;
	el.classList.remove("d-none");
}
