let baseAdmin = "http://" + window.location.hostname + ":" + citajRestPortIzKolacica();
let korisnici = [];
let prijavljeni = null;

window.addEventListener("load", async () => {
	await ucitajPrijavljenog();
	await ucitajKorisnike();
});

function prikaziPoruku(txt, tip = "info") {
	const p = document.getElementById("poruka");
	if (!p) return;
	p.className = `alert alert-${tip}`;
	p.textContent = txt;
	p.classList.remove("d-none");
}

async function ucitajKorisnike() {
	try {
		const odg = await fetch(baseAdmin + "/api/admin/korisnici");
		if (odg.status !== 200) {
			prikaziPoruku("Pristup nije dozvoljen ili niste prijavljeni.", "warning");
			return;
		}
		korisnici = await odg.json();
		renderTablica();
	} catch (e) {
		console.error(e);
		prikaziPoruku("Greška pri dohvatu korisnika.", "danger");
	}
}

function renderTablica() {
	const tbody = document.getElementById("tablicaKorisnici");
	if (!tbody) return;
	tbody.innerHTML = "";
	for (let k of korisnici) {
		const tr = document.createElement("tr");
		if (k.blokiran === 1) tr.classList.add("table-danger");

		const dodajTd = (vrijednost) => {
			const td = document.createElement("td");
			td.textContent = String(vrijednost ?? "");
			tr.appendChild(td);
		};
		dodajTd(k.ime);
		dodajTd(k.prezime);
		dodajTd(k.email);
		dodajTd(k.korime);

		const ulogaTd = document.createElement("td");
		const oznakaUloge = document.createElement("span");
		oznakaUloge.textContent = k.nazivTipa ?? "";
		ulogaTd.appendChild(oznakaUloge);
		if (k.nazivTipa !== "administrator") {
			const novaUloga =
				k.nazivTipa === "moderator" ? "registrirani korisnik" : "moderator";
			const btnUloga = document.createElement("button");
			btnUloga.className = "btn btn-sm btn-outline-primary ms-2";
			btnUloga.textContent =
				novaUloga === "moderator"
					? "Postavi moderatora"
					: "Postavi registriranog";
			btnUloga.addEventListener("click", () =>
				promijeniUlogu(k.idKorisnik, novaUloga)
			);
			ulogaTd.appendChild(btnUloga);
		}
		tr.appendChild(ulogaTd);

		dodajTd(k.blokiran === 1 ? "DA" : "NE");
		dodajTd(k.neuspjesne_prijave ?? 0);

		const akcijeTd = document.createElement("td");
		akcijeTd.className = "d-flex gap-2";

		if (prijavljeni?.idKorisnik === k.idKorisnik) {
			const oznaka = document.createElement("span");
			oznaka.className = "text-muted small";
			oznaka.textContent = "Vlastiti račun";
			akcijeTd.appendChild(oznaka);
		} else {
			const blokBtn = document.createElement("button");
			const blokirajNa = k.blokiran === 1 ? 0 : 1;
			blokBtn.className = `btn btn-sm btn-outline-${k.blokiran === 1 ? "success" : "danger"}`;
			blokBtn.textContent = k.blokiran === 1 ? "Odblokiraj" : "Blokiraj";
			blokBtn.addEventListener("click", () => toggleBlokada(k.idKorisnik, blokirajNa));
			akcijeTd.appendChild(blokBtn);
		}

		if (k.nazivTipa !== "administrator") {
			const ulogaBtn = document.createElement("button");
			if (k.nazivTipa === "obican") {
				ulogaBtn.className = "btn btn-sm btn-outline-primary";
				ulogaBtn.textContent = "Postavi moderatora";
				ulogaBtn.addEventListener("click", () =>
					promijeniUlogu(k.idKorisnik, "moderator")
				);
			} else if (k.nazivTipa === "moderator") {
				ulogaBtn.className = "btn btn-sm btn-outline-secondary";
				ulogaBtn.textContent = "Postavi običnog";
				ulogaBtn.addEventListener("click", () =>
					promijeniUlogu(k.idKorisnik, "obican")
				);
			}
			if (ulogaBtn.textContent) akcijeTd.appendChild(ulogaBtn);
		}

		tr.appendChild(akcijeTd);
		tbody.appendChild(tr);
	}
}

async function toggleBlokada(idKorisnik, blokirajNa) {
	if (prijavljeni?.idKorisnik === idKorisnik) {
		alert("Ne možete blokirati vlastiti račun.");
		return;
	}
	try {
		const ruta =
			blokirajNa === 1
				? `/api/admin/korisnici/${idKorisnik}/blokiraj`
				: `/api/admin/korisnici/${idKorisnik}/odblokiraj`;
		const odg = await fetch(baseAdmin + ruta, { method: "PUT" });
		if (odg.status === 201) {
			await ucitajKorisnike();
		} else {
			const g = await odg.json().catch(() => ({}));
			alert(g.greska ?? "Radnja nije uspjela.");
		}
	} catch (e) {
		console.error(e);
		alert("Greška.");
	}
}

async function promijeniUlogu(idKorisnik, novaUloga) {
	try {
		const odg = await fetch(baseAdmin + `/api/admin/korisnici/${idKorisnik}/uloga`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ novaUloga }),
		});
		if (odg.status === 201) {
			await ucitajKorisnike();
		} else {
			const g = await odg.json().catch(() => ({}));
			alert(g.greska ?? "Promjena uloge nije uspjela.");
		}
	} catch (e) {
		console.error(e);
		alert("Greška.");
	}
}

async function ucitajPrijavljenog() {
	try {
		const odg = await fetch(baseAdmin + "/api/status");
		if (odg.ok) {
			prijavljeni = await odg.json();
		}
	} catch (e) {
		console.error(e);
	}
}
