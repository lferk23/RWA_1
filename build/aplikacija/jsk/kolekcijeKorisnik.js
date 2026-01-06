let osnovniUrl = "http://" + window.location.hostname + ":" + citajRestPortIzKolacica();
let kolekcije = [];
let odabranaKolekcijaId = null;
const paramId = new URLSearchParams(window.location.search).get("id");

window.addEventListener("load", async () => {
	prikaziPoruku("Učitavanje...", "info");
	await ucitajMojeKolekcije();
	postaviUploadFormu();
	postaviDostupni();
	sakrijDostupne();
	if (paramId) {
		const idBroj = parseInt(paramId);
		if (!Number.isNaN(idBroj)) {
			otvoriKolekciju(idBroj);
		}
	}
});

function prikaziPoruku(tekst, tip = "info") {
	const p = document.getElementById("poruka");
	if (!p) return;
	p.className = `alert alert-${tip}`;
	p.textContent = tekst;
	p.classList.remove("d-none");
}

function sakrijPoruku() {
	const p = document.getElementById("poruka");
	if (!p) return;
	p.classList.add("d-none");
}

async function ucitajMojeKolekcije() {
	try {
		const odg = await fetch(osnovniUrl + "/api/kolekcije/moje");
		if (odg.status !== 200) {
			prikaziPoruku("Niste prijavljeni ili nemate kolekcije.", "warning");
			return;
		}
		kolekcije = await odg.json();
		renderKolekcije();
		sakrijPoruku();
	} catch (e) {
		console.error(e);
		prikaziPoruku("Greška pri dohvaćanju kolekcija.", "danger");
	}
}

function renderKolekcije() {
	const div = document.getElementById("mojeKolekcije");
	if (!div) return;
	if (!Array.isArray(kolekcije) || kolekcije.length === 0) {
		div.innerHTML = "<p>Nemate kolekcija.</p>";
		return;
	}
	div.innerHTML = "";
	for (let k of kolekcije) {
		const kol = document.createElement("div");
		kol.className = "col-12 col-md-4";
		const slika = k.slikaUrl ?? k.istaknuta_slika ?? "";
		kol.innerHTML = `
			<div class="card h-100">
				<img src="${slika}" class="card-img-top" alt="slika kolekcije">
				<div class="card-body d-flex flex-column">
					<h5 class="card-title">${k.naziv ?? "Kolekcija"}</h5>
					<p class="card-text small text-muted">${k.opis ?? ""}</p>
					<button class="btn btn-primary mt-auto" data-akcija="otvori" data-id="${k.idKolekcija}">Otvori</button>
				</div>
			</div>
		`;
		div.appendChild(kol);
	}
	const gumbe = div.querySelectorAll("[data-akcija='otvori']");
	for (const btn of gumbe) {
		btn.addEventListener("click", () => {
			const id = parseInt(btn.getAttribute("data-id") ?? "");
			if (!Number.isNaN(id)) {
				window.location.href = `/moje-kolekcije?id=${id}`;
			}
		});
	}
}

async function otvoriKolekciju(idKolekcija) {
	odabranaKolekcijaId = idKolekcija;
	const sekcija = document.getElementById("detaljiSekcija");
	sekcija?.classList.remove("d-none");
	sakrijDostupne();
	const kolekcija = kolekcije.find((k) => k.idKolekcija === idKolekcija);
	if (kolekcija) {
		document.getElementById("detaljiNaziv").textContent = kolekcija.naziv ?? "Kolekcija";
		document.getElementById("istaknutaSlika").value =
			kolekcija.istaknuta_slika ?? "";
		document.getElementById("detaljiJavna").checked = kolekcija.javna == 1;
	}
	await ucitajSadrzajKolekcije(idKolekcija);
	postaviSpremiPostavke();
	sekcija?.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function ucitajSadrzajKolekcije(idKolekcija) {
	const sadrzajDiv = document.getElementById("sadrzajKolekcije");
	sadrzajDiv.innerHTML = "Učitavanje...";
	try {
		const odg = await fetch(osnovniUrl + `/api/kolekcije/${idKolekcija}/sadrzaj`);
		if (odg.status !== 200) {
			sadrzajDiv.innerHTML = "Nije moguće dohvatiti sadržaj.";
			return;
		}
		const podaci = await odg.json();
		renderSadrzaj(podaci);
	} catch (e) {
		console.error(e);
		sadrzajDiv.innerHTML = "Greška pri dohvaćanju sadržaja.";
	}
}

function renderSadrzaj(lista) {
	const sadrzajDiv = document.getElementById("sadrzajKolekcije");
	if (!Array.isArray(lista) || lista.length === 0) {
		sadrzajDiv.innerHTML = "Kolekcija je prazna.";
		return;
	}
	sadrzajDiv.innerHTML = "";
	for (let s of lista) {
		const col = document.createElement("div");
		col.className = "col-12 col-sm-6 col-lg-4";
		const slika = s.slikaUrl ?? s.url ?? "";
		const datum = formatirajDatumVrijeme(s.datumDodavanja);
		col.innerHTML = `
			<div class="card h-100">
				<img src="${slika}" class="card-img-top" alt="slika">
				<div class="card-body d-flex flex-column">
					<h5 class="card-title">${s.naziv ?? ""}</h5>
					<p class="card-text small text-muted mb-1">Autor: ${s.autor ?? "-"}</p>
					<p class="card-text small text-muted mb-1">Datum: ${datum}</p>
					<p class="card-text small text-muted mb-1">Veličina: ${s.velicina ?? ""}</p>
					<p class="card-text small text-muted mb-1">Tip: ${s.tip ?? ""}, Izvor: ${s.izvor ?? ""}</p>
					<div class="d-flex gap-2 mt-auto">
						<button class="btn btn-outline-success btn-sm" data-akcija="istaknuta" data-url="${s.url}">
							Postavi kao naslovnu
						</button>
						<button class="btn btn-outline-danger btn-sm" data-akcija="obrisi" data-id="${s.idSadrzaj}">
							Obriši
						</button>
					</div>
				</div>
			</div>
		`;
		sadrzajDiv.appendChild(col);
	}
	const gIstaknuta = sadrzajDiv.querySelectorAll("[data-akcija='istaknuta']");
	for (const btn of gIstaknuta) {
		btn.addEventListener("click", () => {
			const url = btn.getAttribute("data-url") ?? "";
			postaviIstaknutu(url);
		});
	}
	const gObrisi = sadrzajDiv.querySelectorAll("[data-akcija='obrisi']");
	for (const btn of gObrisi) {
		btn.addEventListener("click", () => {
			const id = parseInt(btn.getAttribute("data-id") ?? "");
			if (!Number.isNaN(id)) obrisiSadrzaj(id);
		});
	}
}

function postaviSpremiPostavke() {
	const btn = document.getElementById("spremiPostavke");
	if (!btn) return;
	btn.replaceWith(btn.cloneNode(true));
	const novi = document.getElementById("spremiPostavke");
	novi?.addEventListener("click", () => spremiPostavke());
}

async function spremiPostavke() {
	if (odabranaKolekcijaId == null) return;
	const javna = document.getElementById("detaljiJavna").checked;
	const istaknuta = document.getElementById("istaknutaSlika").value;
	const kolekcija = kolekcije.find((k) => k.idKolekcija === odabranaKolekcijaId);
	const odg = await fetch(osnovniUrl + `/api/kolekcije/${odabranaKolekcijaId}`, {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			naziv: kolekcija?.naziv,
			opis: kolekcija?.opis,
			javna: javna ? 1 : 0,
			istaknuta_slika: istaknuta,
		}),
	});
	if (odg.status === 201) {
		prikaziPoruku("Postavke spremljene.", "success");
		await ucitajMojeKolekcije();
		const nova = kolekcije.find((k) => k.idKolekcija === odabranaKolekcijaId);
		if (nova) {
			document.getElementById("istaknutaSlika").value = nova.istaknuta_slika ?? "";
			document.getElementById("detaljiJavna").checked = nova.javna == 1;
			document.getElementById("detaljiNaziv").textContent = nova.naziv ?? "Kolekcija";
		}
	} else {
		const g = await odg.json().catch(() => ({}));
		prikaziPoruku(g.greska ?? "Greška pri spremanju.", "danger");
	}
}

function postaviUploadFormu() {
	const forma = document.getElementById("formaUpload");
	if (!forma) return;
	forma.addEventListener("submit", async (e) => {
		e.preventDefault();
		if (odabranaKolekcijaId == null) {
			alert("Odaberite kolekciju prije uploada.");
			return;
		}
		const fd = new FormData(forma);
		fd.append("idKolekcija", String(odabranaKolekcijaId));
		const javno = document.getElementById("uploadJavno").checked;
		fd.append("javno", javno ? "1" : "0");

		try {
			const odg = await fetch(osnovniUrl + "/api/sadrzaj/upload", {
				method: "POST",
				body: fd,
			});
			if (odg.status === 201) {
				alert("Upload uspješan.");
				forma.reset();
				await ucitajSadrzajKolekcije(odabranaKolekcijaId);
			} else {
				const g = await odg.json().catch(() => ({}));
				alert(g.greska ?? "Upload nije uspio.");
			}
		} catch (err) {
			console.error(err);
			alert("Greška pri uploadu.");
		}
	});
}

async function obrisiSadrzaj(idSadrzaj) {
	if (!confirm("Obrisati sadržaj?")) return;
	try {
		const odg = await fetch(osnovniUrl + "/api/sadrzaj/" + idSadrzaj, {
			method: "DELETE",
		});
		if (odg.status === 201) {
			await ucitajSadrzajKolekcije(odabranaKolekcijaId);
		} else {
			const g = await odg.json().catch(() => ({}));
			alert(g.greska ?? "Brisanje nije uspjelo.");
		}
	} catch (e) {
		console.error(e);
		alert("Greška pri brisanju.");
	}
}

function postaviIstaknutu(url) {
	document.getElementById("istaknutaSlika").value = url;
	spremiPostavke();
}

function postaviDostupni() {
	const btn = document.getElementById("btnDostupni");
	if (!btn) return;
	const wrap = document.getElementById("dostupniSadrzaji");
	btn.addEventListener("click", async () => {
		if (odabranaKolekcijaId == null) {
			alert("Odaberite kolekciju prvo.");
			return;
		}
		if (wrap) wrap.classList.remove("d-none");
		await ucitajDostupne();
	});
}

async function ucitajDostupne() {
	const wrap = document.getElementById("dostupniSadrzaji");
	if (!wrap) return;
	wrap.innerHTML = "Učitavanje...";
	try {
		const odg = await fetch(
			osnovniUrl + "/api/sadrzaj/dostupni?kolekcija=" + odabranaKolekcijaId
		);
		if (odg.status !== 200) {
			wrap.innerHTML = "Nije moguće dohvatiti sadržaje.";
			return;
		}
		const lista = await odg.json();
		if (!Array.isArray(lista) || lista.length === 0) {
			wrap.innerHTML = "Nema dostupnih sadržaja.";
			return;
		}
		wrap.innerHTML = "";
		for (let s of lista) {
			const col = document.createElement("div");
			col.className = "col-12 col-md-4";
			const slika = s.slikaUrl ?? s.url ?? "";
			col.innerHTML = `
				<div class="card h-100">
					<img src="${slika}" class="card-img-top" alt="slika">
					<div class="card-body d-flex flex-column">
						<h6 class="card-title">${s.naziv ?? ""}</h6>
						<p class="card-text small text-muted">Izvor: ${s.izvor ?? ""}</p>
						<button class="btn btn-outline-primary mt-auto" data-akcija="dodaj-postojeci" data-id="${s.idSadrzaj}">
							Dodaj u kolekciju
						</button>
					</div>
				</div>`;
			wrap.appendChild(col);
		}
		const gDodaj = wrap.querySelectorAll("[data-akcija='dodaj-postojeci']");
		for (const btn of gDodaj) {
			btn.addEventListener("click", () => {
				const id = parseInt(btn.getAttribute("data-id") ?? "");
				if (!Number.isNaN(id)) dodajPostojeci(id);
			});
		}
	} catch (e) {
		console.error(e);
		wrap.innerHTML = "Greška pri dohvaćanju.";
	}
}

function sakrijDostupne() {
	const wrap = document.getElementById("dostupniSadrzaji");
	if (!wrap) return;
	wrap.classList.add("d-none");
	wrap.innerHTML = "";
}

async function dodajPostojeci(idSadrzaj) {
	if (odabranaKolekcijaId == null) return;
	try {
		const odg = await fetch(osnovniUrl + "/api/sadrzaj/dupliciraj", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				idSadrzaj: idSadrzaj,
				idKolekcija: odabranaKolekcijaId,
			}),
		});
		if (odg.status === 201) {
			await ucitajSadrzajKolekcije(odabranaKolekcijaId);
			await ucitajDostupne();
		} else {
			const g = await odg.json().catch(() => ({}));
			alert(g.greska ?? "Dodavanje nije uspjelo.");
		}
	} catch (e) {
		console.error(e);
		alert("Greška pri dodavanju.");
	}
}
