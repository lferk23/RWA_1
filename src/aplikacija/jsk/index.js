let portRest = citajRestPortIzKolacica();
let osnovniUrl =
	"http://" + window.location.hostname + ":" + portRest + "/api/kolekcije/javne";

window.addEventListener("load", () => {
	dohvatiJavneKolekcije();
});

async function dohvatiJavneKolekcije() {
	const kolekcijeDiv = document.getElementById("kolekcije");
	kolekcijeDiv.innerHTML = "Učitavanje...";
	try {
		const odgovor = await fetch(osnovniUrl);
		if (odgovor.status !== 200) {
			kolekcijeDiv.innerHTML = "Greška u dohvatu kolekcija";
			return;
		}
		const podaci = await odgovor.json();
		prikaziKolekcije(podaci);
	} catch (e) {
		console.error(e);
		kolekcijeDiv.innerHTML = "Greška u dohvatu kolekcija";
	}
}

function prikaziKolekcije(kolekcije) {
	const kolekcijeDiv = document.getElementById("kolekcije");
	if (!Array.isArray(kolekcije) || kolekcije.length === 0) {
		kolekcijeDiv.innerHTML = "Nema javnih kolekcija.";
		return;
	}

	kolekcijeDiv.innerHTML = "";
	for (let k of kolekcije) {
		const opis = k.opis ?? "";
		const slika = k.slikaUrl ?? k.istaknuta_slika ?? "";
		const kolona = document.createElement("div");
		kolona.className = "col-12 col-sm-6 col-md-4";
		kolona.innerHTML = `
			<div class="card h-100">
				<img src="${slika}" class="card-img-top" alt="istaknuta slika ${k.naziv}">
				<div class="card-body">
					<h5 class="card-title">${k.naziv}</h5>
					<p class="card-text">${opis}</p>
					<a class="btn btn-primary w-100" href="/kolekcija.html?id=${k.idKolekcija ?? ""}">Vidi kolekciju</a>
				</div>
			</div>
		`;
		kolekcijeDiv.appendChild(kolona);
	}
}
