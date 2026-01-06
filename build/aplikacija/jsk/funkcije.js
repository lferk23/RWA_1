function prikaziStranicenje(str, ukupno, funkcijaZaDohvat) {
	const prikaz = document.getElementById("stranicenje");
	if (!prikaz) return;
	const pozovi =
		typeof funkcijaZaDohvat === "function"
			? funkcijaZaDohvat
			: window[funkcijaZaDohvat];
	if (typeof pozovi !== "function") return;

	prikaz.innerHTML = "";
	const trenutna = parseInt(str);

	const dodaj = (label, cilj, disabled = false) => {
		const btn = document.createElement("button");
		btn.type = "button";
		btn.textContent = label;
		btn.disabled = disabled;
		btn.addEventListener("click", () => pozovi(cilj));
		prikaz.appendChild(btn);
	};

	if (trenutna > 1) {
		dodaj("<<", 1);
		dodaj("<", trenutna - 1);
	}
	dodaj(`${trenutna}/${ukupno}`, trenutna, true);
	if (trenutna < ukupno) {
		dodaj(">", trenutna + 1);
		dodaj(">>", ukupno);
	}
}

function citajRestPortIzKolacica() {
	const cookies = document.cookie.split(";");
	for (let i = 0; i < cookies.length; i++) {
		const cookie = cookies[i].trim();
		if (cookie.startsWith("portRest=")) {
			const vrijednost = cookie.substring("portRest=".length);
			if (vrijednost) {
				const broj = parseInt(vrijednost, 10);
				if (!Number.isNaN(broj)) return String(broj);
			}
		}
	}
	return window.location.port || null;
}

function formatirajDatumVrijeme(vrijednost) {
	if (!vrijednost) return "";
	const d = new Date(vrijednost);
	if (Number.isNaN(d.getTime())) return vrijednost;
	const dd = String(d.getDate()).padStart(2, "0");
	const mm = String(d.getMonth() + 1).padStart(2, "0");
	const yyyy = d.getFullYear();
	const hh = String(d.getHours()).padStart(2, "0");
	const mi = String(d.getMinutes()).padStart(2, "0");
	const ss = String(d.getSeconds()).padStart(2, "0");
	return `${dd}.${mm}.${yyyy} ${hh}:${mi}:${ss}`;
}
