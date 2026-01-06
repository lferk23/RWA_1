async function dodajKorisnika(event, korisnik) {
	event.preventDefault();
	let tijelo = {
		ime: korisnik.ime.value,
		prezime: korisnik.prezime.value,
		adresa: korisnik.adresa.value,
		lozinka: korisnik.lozinka.value,
		email: korisnik.email.value,
		korime: korisnik.korime.value,
	};

	let zaglavlje = new Headers();
	zaglavlje.set("Content-Type", "application/json");

	let parametri = {
		method: "POST",
		body: JSON.stringify(tijelo),
		headers: zaglavlje,
	};
	let odgovor = await fetch(
		"http://" +
			window.location.hostname +
			":" +
			citajRestPortIzKolacica() +
			"/api/korisnici",
		parametri
	);

	let poruka = document.getElementById("poruka");
	if (odgovor.status === 201) {
		poruka.innerHTML = "Korisnik dodan! Možete se prijaviti!";
	} else {
		let greska = JSON.parse(await odgovor.text());
		poruka.innerHTML = odgovor.status + "<br>" + greska.greska;
	}
}

window.addEventListener("load", () => {
	const forma = document.querySelector("form");
	if (forma) {
		forma.addEventListener("submit", (event) =>
			dodajKorisnika(event, forma)
		);
	}
});
