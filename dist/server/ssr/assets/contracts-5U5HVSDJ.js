import { r as createLucideIcon } from "./loader-circle-DZHZQABj.js";
/**
* @license lucide-react v1.31.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleCheck = createLucideIcon("circle-check", [["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]);
//#endregion
//#region lib/contracts.ts
var roleNames = {
	ADMIN: "Administrador",
	GESTOR: "Gestor de ambientes",
	OPERADOR: "Atendimento de chaves",
	RESERVANTE: "Docente / reservante",
	AUDITOR: "Auditor (leitura)"
};
var statusNames = {
	CONFIRMED: "Confirmada",
	CHECKED_OUT: "Chave retirada",
	COMPLETED: "Concluída",
	CANCELLED: "Cancelada"
};
var actionNames = {
	CREATED: "Reserva confirmada",
	RESCHEDULED: "Reserva reagendada",
	CANCELLED: "Reserva cancelada",
	CHECKED_OUT: "Chave retirada",
	COMPLETED: "Chave devolvida",
	ENV_CREATED: "Ambiente cadastrado",
	ENV_UPDATED: "Ambiente atualizado",
	MEMBER_CREATED: "Acesso cadastrado",
	MEMBER_UPDATED: "Acesso atualizado",
	RECEIPT_ISSUED: "Comprovante emitido"
};
var timeZone = "America/Bahia";
function localDay(iso) {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(new Date(iso));
}
function localTime(iso) {
	return new Intl.DateTimeFormat("pt-BR", {
		timeZone,
		hour: "2-digit",
		minute: "2-digit"
	}).format(new Date(iso));
}
function formatDate(iso) {
	return new Intl.DateTimeFormat("pt-BR", {
		timeZone,
		day: "2-digit",
		month: "2-digit",
		year: "numeric"
	}).format(new Date(iso));
}
function toUtc(day, time) {
	return (/* @__PURE__ */ new Date(`${day}T${time}:00-03:00`)).toISOString();
}
function csvCell(value) {
	let s = String(value ?? "");
	if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
	return "\"" + s.replaceAll("\"", "\"\"") + "\"";
}
//#endregion
export { localTime as a, toUtc as c, localDay as i, CircleCheck as l, csvCell as n, roleNames as o, formatDate as r, statusNames as s, actionNames as t };
