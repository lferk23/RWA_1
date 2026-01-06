export interface SadrzajI {
	idSadrzaj?: number;
	idKolekcija?: number;
	idKorisnik?: number;
	naziv: string;
	url: string;
	izvor: "tmdb" | "upload";
	autor?: string | null;
	datumDodavanja?: string;
	velicina?: number | null;
	tip?: string;
	javno: number;
}

export interface TMDBSlikeI {
	backdrops: Array<TMDBSlikaI>;
	posters: Array<TMDBSlikaI>;
	id: number;
}

export interface TMDBSlikaI {
	aspect_ratio: number;
	height: number;
	iso_639_1: string | null;
	file_path: string;
	vote_average: number;
	vote_count: number;
	width: number;
}
