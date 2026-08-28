import { E as __toESM, b as require_react, n as require_jsx_runtime } from "../index.js";
import { n as KeyRound, t as LoaderCircle } from "./loader-circle-DZHZQABj.js";
import { a as Input, n as Button, t as api } from "./api-BC9xlWEp.js";
//#region app/account-access.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AccountAccess({ change = false }) {
	const [setup, setSetup] = (0, import_react.useState)(false), [ready, setReady] = (0, import_react.useState)(change), [name, setName] = (0, import_react.useState)(""), [email, setEmail] = (0, import_react.useState)(""), [token, setToken] = (0, import_react.useState)(""), [current, setCurrent] = (0, import_react.useState)(""), [password, setPassword] = (0, import_react.useState)(""), [confirm, setConfirm] = (0, import_react.useState)(""), [error, setError] = (0, import_react.useState)(""), [busy, setBusy] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!change) api("/auth/status").then((d) => {
			setSetup(d.setup);
			setReady(true);
		}).catch((e) => setError(e.message));
	}, [change]);
	async function submit(e) {
		e.preventDefault();
		setError("");
		if ((setup || change) && password !== confirm) {
			setError("As senhas não conferem.");
			return;
		}
		setBusy(true);
		try {
			await api("/auth/" + (change ? "change-password" : setup ? "setup" : "login"), "POST", change ? {
				current_password: current,
				password
			} : setup ? {
				name,
				email,
				password,
				token
			} : {
				email,
				password
			});
			window.location.assign("/");
		} catch (e) {
			setError(e.message);
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "account-shell",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "account-card",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "brand-line",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "brand-symbol",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, {})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: ["KeyControl", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "SENAI ALAGOINHAS" })] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "eyebrow",
					children: "DOCENTES E PROGRAMAÇÃO"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: change ? "Troque sua senha" : setup ? "Configurar administrador" : "Acesse sua conta" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: change ? "Defina uma senha pessoal antes de consultar o cronograma." : setup ? "Use o código exibido no terminal do servidor. A configuração é feita uma única vez." : "Entre com o e-mail cadastrado pelo administrativo para consultar sua programação." }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: submit,
					className: "form-body",
					children: [
						setup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["Nome do administrador", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							required: true,
							autoComplete: "name",
							minLength: 2,
							maxLength: 100,
							value: name,
							onChange: (e) => setName(e.target.value)
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["Código de configuração", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							required: true,
							autoComplete: "off",
							value: token,
							onChange: (e) => setToken(e.target.value)
						})] })] }),
						!change && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["E-mail", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							required: true,
							type: "email",
							autoComplete: "username",
							value: email,
							onChange: (e) => setEmail(e.target.value)
						})] }),
						change && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["Senha atual ou temporária", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							required: true,
							type: "password",
							autoComplete: "current-password",
							maxLength: 128,
							value: current,
							onChange: (e) => setCurrent(e.target.value)
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [setup || change ? "Nova senha (mínimo 12 caracteres)" : "Senha", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							required: true,
							type: "password",
							minLength: setup || change ? 12 : 1,
							maxLength: 128,
							autoComplete: setup || change ? "new-password" : "current-password",
							value: password,
							onChange: (e) => setPassword(e.target.value)
						})] }),
						(setup || change) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["Repita a nova senha", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							required: true,
							type: "password",
							minLength: 12,
							maxLength: 128,
							autoComplete: "new-password",
							value: confirm,
							onChange: (e) => setConfirm(e.target.value)
						})] }),
						error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "form-error",
							role: "alert",
							children: error
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							disabled: !ready || busy,
							children: [
								busy && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
									className: "animate-spin",
									size: 16
								}),
								" ",
								change ? "Salvar senha" : setup ? "Criar acesso administrativo" : "Entrar"
							]
						}),
						!setup && !change && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Primeiro acesso ou senha esquecida? Solicite uma senha temporária ao administrativo. Não é necessário ter conta no ChatGPT." }),
						change && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							onClick: () => void api("/auth/logout", "POST", {}).then(() => window.location.assign("/")),
							children: "Sair desta conta"
						})
					]
				})
			]
		})
	});
}
//#endregion
export { AccountAccess as default };
