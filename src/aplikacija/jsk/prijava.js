async function prijaviKorisnika(event, korisnik) {
	event.preventDefault();
	let tijelo = {
		lozinka: korisnik.lozinka.value,
	};

	let zaglavlje = new Headers();
	zaglavlje.set("Content-Type", "application/json");

	let parametri = {
		method: "POST",
		body: JSON.stringify(tijelo),
		headers: zaglavlje,
		credentials: 'include',
	};
	let odgovor = await fetch(
		"http://" +
			window.location.hostname +
			":" +
			citajRestPortIzKolacica() +
			"/api/korisnici/" +
			korisnik.korime.value +
			"/prijava",
		parametri
	);

	let porukaEl = document.getElementById("poruka");
	if (odgovor.status == 200) {
		let odg = await odgovor.json();
		porukaEl.className = "alert alert-success";
		porukaEl.innerHTML = odg.poruka || "Prijava uspješna";
		setTimeout(() => {
			window.location.href = "/";
		}, 1500);
	} else {
		let greska = await odgovor.json();
		porukaEl.className = "alert alert-danger";
		if(odgovor.status == 404)
			porukaEl.innerHTML = "Korisničko ime ne smije biti prazno!";
		else
			porukaEl.innerHTML = greska.poruka || greska.greska || "Greška pri prijavi";
	}	
}

window.addEventListener("load", () => {
	const forma = document.querySelector("form");
	if (forma) {
		forma.addEventListener("submit", (event) =>
			prijaviKorisnika(event, forma)
		);
	}
});
