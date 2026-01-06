let portRest = citajRestPortIzKolacica();
const baseRest = "http://" + window.location.hostname + ":" + portRest;

window.addEventListener("load", () => {
	const id = new URLSearchParams(window.location.search).get("id");
	if (!id) {
		document.getElementById("poruka").innerText = "Nije odabrana kolekcija.";
		document.getElementById("filmovi").innerText = "";
		return;
	}
	ucitajKolekciju(id);
	ucitajSadrzaj(id);
});

async function ucitajKolekciju(id) {
	try {
		const odgovor = await fetch(baseRest + "/api/kolekcije/" + id);
		if (odgovor.status !== 200) {
			document.getElementById("poruka").innerText =
				"Kolekcija ne postoji ili nije javna.";
			return;
		}
		const kolekcija = await odgovor.json();
		document.getElementById("naslov").innerText = kolekcija.naziv ?? "Kolekcija";
		document.getElementById("opis").innerText = kolekcija.opis ?? "";
	} catch (e) {
		console.error(e);
		document.getElementById("poruka").innerText =
			"Greška pri dohvaćanju kolekcije.";
	}
}

async function ucitajFilmove(id) {
	const filmoviDiv = document.getElementById("filmovi");
	filmoviDiv.innerHTML = "Učitavanje...";
	try {
		const odgovor = await fetch(baseRest + "/api/kolekcije/" + id + "/sadrzaj");
		if (odgovor.status !== 200) {
			filmoviDiv.innerHTML = "Nije moguće dohvatiti sadržaj.";
			return;
		}
		const sadrzaji = await odgovor.json();
		const vidljivi = Array.isArray(sadrzaji) ? sadrzaji : [];
		if (vidljivi.length === 0) {
			filmoviDiv.innerHTML = "Ova kolekcija nema javnih sadržaja.";
			return;
		}
		filmoviDiv.innerHTML = "";
		for (let f of vidljivi) {
			const poster = f.slikaUrl ?? f.url ?? "";
			const kolona = document.createElement("div");
			kolona.className = "col-12 col-sm-6 col-md-4";
			const datum = formatirajDatumVrijeme(f.datumDodavanja);
			kolona.innerHTML = `
				<div class="card h-100">
					<img src="${poster}" class="card-img-top" alt="slika ${f.naziv ?? ""}">
					<div class="card-body d-flex flex-column">
						<h5 class="card-title">${f.naziv ?? "Sadržaj"}</h5>
						<p class="card-text small text-muted mb-1">Autor: ${f.autor ?? "-"}</p>
						<p class="card-text small text-muted mb-1">Datum: ${datum}</p>
						<p class="card-text small text-muted mb-1">Izvor: ${f.izvor ?? ""} | Tip: ${f.tip ?? ""}</p>
						<p class="card-text flex-grow-1">${f.opis ?? ""}</p>
					</div>
				</div>`;
			filmoviDiv.appendChild(kolona);
		}
	} catch (e) {
		console.error(e);
		filmoviDiv.innerHTML = "Greška pri dohvaćanju sadržaja.";
	}
}

function ucitajSadrzaj(id) {
	return ucitajFilmove(id);
}
