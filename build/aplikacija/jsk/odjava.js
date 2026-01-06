window.addEventListener("load", async () => {
	await odjaviKorisnika();
});

async function odjaviKorisnika() {
	let porukaEl = document.getElementById("poruka");

	try {
		let zaglavlje = new Headers();
		zaglavlje.set("Content-Type", "application/json");

		let parametri = {
			method: "POST",
			headers: zaglavlje,
			credentials: 'include',
		};

		let odgovor = await fetch(
			"http://localhost:" + citajRestPortIzKolacica() + "/api/korisnici/odjava",
			parametri
		);

		if (odgovor.status == 200) {
			let odg = await odgovor.json();
			porukaEl.className = "alert alert-success";
			porukaEl.innerHTML = odg.poruka || "Uspješno ste odjavljeni.";
		} else {
			let greska = await odgovor.json();
			porukaEl.className = "alert alert-warning";
			porukaEl.innerHTML = greska.poruka || greska.greska || "Greška pri odjavi";
		}
	} catch (error) {
		console.error(error);
		porukaEl.className = "alert alert-warning";
		porukaEl.innerHTML = "Odjavljeni";
	}

	setTimeout(() => {
		window.location.href = "/";
	}, 1500);
}
