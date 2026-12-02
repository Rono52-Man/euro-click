/** Self-contained styles for the maintenance and sign-in screens. */
export const authScreenCss = `
:root:has(.ec-auth){color-scheme:light}
body:has(.ec-auth){margin:0;min-height:100vh;background:#fffaf6;color:#091c43}
.admin-shell:has(.ec-auth),.admin-denied:has(.ec-auth){background:transparent;padding:0;min-height:100vh}
.ec-auth,.ec-auth *,.ec-auth *::before,.ec-auth *::after{box-sizing:border-box}
.ec-auth{
  min-height:100vh;
  display:grid;
  place-items:center;
  padding:32px 20px;
  color:#091c43;
  color-scheme:light;
  background:
    radial-gradient(ellipse 80% 50% at 100% 0%, rgba(255,213,190,.78), transparent 58%),
    radial-gradient(ellipse 72% 46% at 0% 100%, rgba(221,236,255,.95), transparent 56%),
    linear-gradient(180deg,#fffaf6 0%,#f4f7fb 100%);
  font-family:Heebo,Assistant,system-ui,"Segoe UI",Arial,sans-serif;
  font-size:16px;
  line-height:1.45;
}
.ec-auth-wrap{width:min(420px,100%)}
.ec-auth-card{
  background:#fff;
  border:1px solid rgba(7,29,76,.1);
  border-radius:28px;
  box-shadow:0 22px 50px rgba(7,29,76,.1),0 1px 2px rgba(7,29,76,.04);
  overflow:hidden;
}
.ec-auth-accent{height:4px;background:linear-gradient(90deg,#ffc6a3,#ff9e6f 42%,#0752a7)}
.ec-auth-body{padding:28px 28px 30px;display:grid;gap:0}
.ec-brand{display:flex;align-items:center;gap:12px;color:#071d4c;text-decoration:none}
.ec-brand strong{display:block;font-size:1.5rem;line-height:1;font-weight:900}
.ec-brand small{display:block;margin-top:5px;font-size:.68rem;letter-spacing:.22em;font-weight:700;color:#5c6d82}
.ec-mark{position:relative;width:42px;height:40px;display:block;flex:none;transform:rotate(-10deg)}
.ec-mark i{position:absolute;width:30px;height:10px;border-radius:2px;right:1px;transform:skew(-22deg)}
.ec-mark i:nth-child(1){top:4px;background:#ffc6a3}
.ec-mark i:nth-child(2){top:14px;background:#ff9e6f;right:5px}
.ec-mark i:nth-child(3){top:24px;background:#0752a7;right:9px}
.ec-kicker{
  margin:18px 0 0;
  display:inline-flex;
  width:fit-content;
  align-items:center;
  background:#fff1e6;
  color:#9a4318;
  border-radius:999px;
  padding:4px 11px;
  font-size:12px;
  font-weight:800;
}
.ec-auth h1{
  margin:12px 0 0;
  font-size:clamp(1.75rem,4vw,2.15rem);
  line-height:1.15;
  font-weight:800;
  letter-spacing:-.02em;
  color:#071d4c;
}
.ec-lede{margin:10px 0 0;color:#3e5168;font-size:1rem;line-height:1.65;font-weight:500}
.ec-lede+.ec-lede{margin-top:8px}
.ec-auth form{display:grid;gap:14px;margin-top:22px}
.ec-auth label{display:grid;gap:6px;font-size:.92rem;font-weight:700;color:#16325c}
.ec-auth input{
  width:100%;
  min-height:48px;
  border:1px solid #d5dbe6;
  border-radius:12px;
  padding:0 14px;
  background:#fff;
  color:#091c43;
  font:inherit;
  font-size:16px;
}
.ec-auth input[dir="ltr"]{text-align:left}
.ec-auth input:focus{
  outline:none;
  border-color:#084da8;
  box-shadow:0 0 0 4px rgba(8,77,168,.16);
}
.ec-auth input:-webkit-autofill{
  -webkit-text-fill-color:#091c43;
  box-shadow:0 0 0 1000px #fff inset;
}
.ec-auth-body > .ec-alert{margin-top:18px}
.ec-alert{
  margin:0;
  border-radius:12px;
  padding:12px 14px;
  background:#fff1f1;
  border:1px solid #f0c4c4;
  color:#9d2424;
  font-weight:700;
  line-height:1.5;
  font-size:.95rem;
}
.ec-button{
  appearance:none;
  display:flex;
  align-items:center;
  justify-content:center;
  width:100%;
  min-height:48px;
  border:0;
  border-radius:14px;
  background:#084da8;
  color:#fff;
  font:inherit;
  font-size:1rem;
  font-weight:800;
  text-decoration:none;
  cursor:pointer;
  box-shadow:0 8px 18px rgba(8,77,168,.22);
}
.ec-button:hover{background:#063e88;box-shadow:0 10px 22px rgba(8,77,168,.28)}
.ec-button:active{transform:translateY(1px)}
.ec-button:focus-visible,.ec-quiet:focus-visible,.ec-auth-links a:focus-visible{outline:3px solid #b9d2f5;outline-offset:2px}
.ec-actions{display:grid;gap:12px;margin-top:22px;justify-items:center}
.ec-quiet,.ec-auth-links a{color:#5c6d82;font-size:.92rem;font-weight:700;text-decoration:none}
.ec-quiet:hover,.ec-auth-links a:hover{color:#084da8}
.ec-auth-links{display:flex;justify-content:center;margin-top:16px}
@media (max-width:480px){
  .ec-auth{padding:20px 16px}
  .ec-auth-card{border-radius:22px}
  .ec-auth-body{padding:24px 20px 22px}
}
`.trim();
