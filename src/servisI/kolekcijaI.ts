export interface KolekcijaI {
	idKolekcija?: number;
	naziv: string;
	opis?: string | null;
	javna: number;
	datumKreiranja?: string;
	istaknuta_slika?: string | null;
	slikaUrl?: string;
}
