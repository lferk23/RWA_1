const osnovniUrl = (() => {
	const port = citajRestPortIzKolacica();
	const host = window.location.hostname;
	if (port) return `http://${host}:${port}`;
	return window.location.origin;
})();
let poruka = document.getElementById("poruka");
let kolekcijeKorisnika = [];
let trenutniFilmovi = [];

window.addEventListener("load", async () => {
	poruka = document.getElementById("poruka");
	await ucitajKolekcije();
	dajFilmove(1);
	document
		.getElementById("filter")
		.addEventListener("keyup", () => dajFilmove(1));
});

async function ucitajKolekcije() {
	try {
		const odg = await fetch(osnovniUrl + "/api/kolekcije/moje", {
			credentials: "include",
		});
		if (odg.status === 200) {
			kolekcijeKorisnika = await odg.json();
			return;
		}
		if (odg.status === 401) {
			kolekcijeKorisnika = [];
			poruka.innerHTML = "Prijavite se da biste dodavali slike u kolekcije.";
		}
	} catch (e) {
		console.error(e);
	}
}

async function dajFilmove(str) {
	poruka.innerHTML = "";
	document.getElementById("galerija").innerHTML = "";
	const upit = dajFilter().trim();
	if (upit === "") {
		document.getElementById("sadrzaj").innerHTML = "Upišite pojam za pretragu.";
		prikaziStranicenje(1, 1, dajFilmove);
		return;
	}
	try {
		let odgovor = await fetch(
			osnovniUrl +
				"/api/tmdb/filmovi?stranica=" +
				str +
				"&trazi=" +
				encodeURIComponent(upit),
			{ method: "GET", credentials: "include", mode: "cors" }
		);
		if (odgovor.status == 200) {
			let podaci = await odgovor.json();
			trenutniFilmovi = podaci.results ?? [];
			prikaziFilmove(trenutniFilmovi);
			prikaziStranicenje(podaci.page, podaci.total_pages, dajFilmove);
		} else if (odgovor.status == 401 || odgovor.status == 403) {
			document.getElementById("sadrzaj").innerHTML = "";
			poruka.innerHTML =
				"Neautorizirani pristup! Prijavite se kao običan korisnik.";
			console.warn("TMDB pretraga nedostupna, status", odgovor.status);
		} else {
			poruka.innerHTML =
				"Greška u dohvatu filmova (status " + odgovor.status + ").";
			console.error(
				"TMDB pretraga status",
				odgovor.status,
				await odgovor.text().catch(() => "")
			);
		}
	} catch (e) {
		console.error(e);
		poruka.innerHTML = "Greška u dohvatu filmova!";
	}
}

function prikaziFilmove(filmovi) {
	const glavna = document.getElementById("sadrzaj");
	if (!Array.isArray(filmovi) || filmovi.length === 0) {
		glavna.innerHTML = "Nema rezultata.";
		return;
	}

	let prikaz = '<div class="row g-3">';
	for (let f of filmovi) {
		const poster =
			f.poster_path != null
				? "https://image.tmdb.org/t/p/w300" + f.poster_path
				: "";
		const naziv = f.title ?? f.original_title ?? "Film";
		const nazivEsc = naziv.replace(/"/g, "&quot;");
		prikaz += `<div class="col-12 col-sm-6 col-lg-4">
			<div class="card h-100">
				<img src="${poster}" class="card-img-top" alt="poster ${f.title ?? ""}">
				<div class="card-body d-flex flex-column">
					<h5 class="card-title">${naziv}</h5>
					<p class="card-text small text-muted">${f.release_date ?? ""}</p>
					<p class="card-text flex-grow-1 small">${f.overview ?? ""}</p>
					<button class="btn btn-primary mt-2" data-akcija="prikazi-slike" data-film-id="${f.id}" data-film-naziv="${nazivEsc}">Prikaži slike</button>
				</div>
			</div>
		</div>`;
	}
	prikaz += "</div>";
	glavna.innerHTML = prikaz;
	const gumbe = glavna.querySelectorAll("[data-akcija='prikazi-slike']");
	for (const btn of gumbe) {
		btn.addEventListener("click", () => {
			const id = parseInt(btn.getAttribute("data-film-id") ?? "");
			const naziv = btn.getAttribute("data-film-naziv") ?? "";
			if (!Number.isNaN(id)) prikaziSlike(id, naziv);
		});
	}
}

async function prikaziSlike(idFilma, nazivFilma) {
	const galerija = document.getElementById("galerija");
	galerija.innerHTML = "Učitavanje slika...";
	const nazivSigurno = (nazivFilma || "").replace(/"/g, "&quot;");
	try {
		const odg = await fetch(osnovniUrl + "/api/tmdb/filmovi/" + idFilma + "/slike", {
			credentials: "include",
			mode: "cors",
		});
		if (odg.status !== 200) {
			galerija.innerHTML = "Nije moguće dohvatiti slike (provjerite prijavu/ulogu).";
			return;
		}
		const slike = await odg.json();
		if (!Array.isArray(slike) || slike.length === 0) {
			galerija.innerHTML = "Nema slika za odabrani film.";
			return;
		}
		let kartice = "";
		for (let s of slike) {
			kartice += `<div class="col-12 col-sm-6 col-lg-4">
				<div class="card h-100">
					<img src="${s.url}" class="card-img-top" alt="slika" style="max-height: 200px; object-fit: cover;">
					<div class="card-body d-flex flex-column">
						<span class="badge bg-secondary mb-2">${s.tip}</span>
						<button class="btn btn-outline-primary mt-auto" data-akcija="dodaj-sliku" data-url="${s.url}" data-naziv="${nazivSigurno}">Dodaj u kolekciju</button>
					</div>
				</div>
			</div>`;
		}
		galerija.innerHTML = `
			<div class="col-12">
				<div class="border border-info rounded p-3 shadow-sm">
					<h3 class="h5 mb-3">Slike za: ${nazivFilma || "film"}</h3>
					<div id="odabirKolekcijeForm"></div>
					<div class="row g-3">${kartice}</div>
				</div>
			</div>`;
		const gumbe = galerija.querySelectorAll("[data-akcija='dodaj-sliku']");
		for (const btn of gumbe) {
			btn.addEventListener("click", () => {
				const urlSlike = btn.getAttribute("data-url") ?? "";
				const naziv = btn.getAttribute("data-naziv") ?? "";
				dodajSlikuUKolekciju(urlSlike, naziv);
			});
		}
		galerija.scrollIntoView({ behavior: "smooth", block: "start" });
	} catch (e) {
		console.error(e);
		galerija.innerHTML = "Greška pri dohvaćanju slika.";
	}
}

async function dodajSlikuUKolekciju(urlSlike, nazivFilma) {
	if (!kolekcijeKorisnika || kolekcijeKorisnika.length === 0) {
		alert("Nema kolekcija za odabir ili niste prijavljeni.");
		return;
	}
	const formSlot = document.getElementById("odabirKolekcijeForm");
	if (!formSlot) return;

	let opcije = "";
	for (const k of kolekcijeKorisnika) {
		opcije += `<option value="${k.idKolekcija}">${k.naziv ?? "Kolekcija " + k.idKolekcija}</option>`;
	}

	formSlot.innerHTML = `
		<div class="alert alert-info">
			<div class="d-flex justify-content-between align-items-center mb-2">
				<div>
					<div class="small text-muted">Dodavanje slike</div>
					<div class="fw-semibold">${nazivFilma || "Slika"}</div>
				</div>
				<button type="button" class="btn-close" aria-label="Zatvori" id="zatvoriFormu"></button>
			</div>
			<form class="row g-2" id="formaDodajSliku">
				<div class="col-12 col-md-6">
					<label class="form-label">Kolekcija</label>
					<select class="form-select" name="kolekcija">${opcije}</select>
				</div>
				<div class="col-12 col-md-3 d-flex align-items-end">
					<div class="form-check">
						<input class="form-check-input" type="checkbox" id="javnoCheck">
						<label class="form-check-label" for="javnoCheck">Javno</label>
					</div>
				</div>
				<div class="col-12 col-md-3 d-flex align-items-end">
					<button type="submit" class="btn btn-primary w-100">Spremi</button>
				</div>
			</form>
		</div>
	`;

	const form = document.getElementById("formaDodajSliku");
	const zatvori = document.getElementById("zatvoriFormu");
	zatvori?.addEventListener("click", () => (formSlot.innerHTML = ""));
	form?.addEventListener("submit", (e) => {
		e.preventDefault();
		const selectEl = form?.querySelector("select[name='kolekcija']");
		const checkboxEl = form?.querySelector("#javnoCheck");
		const idKolekcija = parseInt(selectEl ? selectEl.value : "");
		const javno = checkboxEl && checkboxEl.checked;
		posaljiSlikuUKolekciju(urlSlike, nazivFilma, idKolekcija, javno).then(() => {
			formSlot.innerHTML = "";
		});
	});
	formSlot.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function posaljiSlikuUKolekciju(urlSlike, nazivFilma, idKolekcija, javno) {
	if (Number.isNaN(idKolekcija)) return;
	try {
		const odgovor = await fetch(osnovniUrl + "/api/sadrzaj/tmdb", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			credentials: "include",
			mode: "cors",
			body: JSON.stringify({
				idKolekcija: idKolekcija,
				url: urlSlike,
				naziv: nazivFilma || "TMDB slika",
				javno: javno ? 1 : 0,
			}),
		});
		if (odgovor.status === 201) {
			alert("Slika dodana u kolekciju.");
		} else if (odgovor.status === 403 || odgovor.status === 401) {
			alert("Nedostaje prava/prijava. Slika nije dodana.");
		} else {
			const greska = await odgovor.json().catch(() => ({}));
			alert("Greška: " + (greska.greska ?? "Dodavanje nije uspjelo."));
		}
	} catch (e) {
		console.error(e);
		alert("Greška pri dodavanju slike.");
	}
}

function dajFilter() {
	return document.getElementById("filter").value;
}
