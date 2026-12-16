# CPRG-312 Phase 4 – Security Testing and Ethical and Legal Considerations

This section can be appended to the existing Phase 3 README; retain prior installation and deployment instructions.

## Project overview and scope

CPRG-312 Phase 4 – Security Testing and Ethical and Legal Considerations. This project extends the Secure User Profile Dashboard developed in Phase 3. The application uses Vue.js, Node.js/Express, Nginx on Vultr, MongoDB Atlas and Google OAuth. The evaluation was performed on the project’s deployed test website and local frontend project directories. The documented security checks were limited in scope; they are not a guarantee of security or legal compliance.

Repository: https://github.com/zhanght825/CPRG-312-A. Test website: https://huitaoz.top/cprg-312/. Testing evidence dated December 16, 2026. Existing Phase 3 controls described in project documentation include HTTPS, JWT authentication, RBAC, CSRF protection, Argon2id password hashing, input validation, Vue text escaping and AES-256-GCM encryption of private email and bio fields.

## Part A – Threat Modeling

The original diagrams.net threat model and STRIDE table are retained unchanged in docs/phase4/threat-model.drawio. The model separates the browser/Vue, Vultr/Nginx/Express and external MongoDB Atlas. Arrows represent data flows; component regions represent trust zones. The internal proxy protocol and port are shown as originally drawn and have not been independently verified against the production configuration.

| Critical asset | Reason for protection |
| --- | --- |
| User profile, email and bio | Personal information; unauthorized access or changes affect privacy and integrity. |
| Password hashes, access tokens and session data | Protect authenticated identity and account access. |
| Database records and credentials | Prevent disclosure, tampering and service interruption. |
| Application code, npm packages, server configuration and encryption keys | Protect the integrity of deployment and security controls. |

Supplementary qualitative assessment (not a change to the original diagram): the risk levels below retain the original table. Impact and likelihood are planning estimates, not measured exploit probabilities. High impact + medium/high likelihood is High; medium impact + medium likelihood is Medium.

| Threat / location | STRIDE | Impact | Likelihood | Risk |
| --- | --- | --- | --- | --- |
| XSS / browser | T, I | High | Medium | High |
| Cookie hijacking / browser | S, I | High | Medium | High |
| CSRF / browser and API | S, T | High | Medium | High |
| NoSQL injection / API | T, I | High | Medium | High |
| Session hijacking / API | S | High | Medium | High |
| Brute-force attack / login | S | High | Medium | High |
| Unauthorized access / API | E | Medium | Medium | Medium |
| Vulnerable dependencies | Depends on outcome; D for semver ReDoS | High | Medium | High |
| Sensitive data exposure / API | I | High | Medium | High |
| Unauthorized access / Atlas | E | High | Medium | High |
| DoS / Nginx | D | High | Medium | High |
| Security misconfiguration / Nginx | T, I | Medium | Medium | Medium |

STRIDE means Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service and Elevation of Privilege. The original model has no specific R entry; inadequate audit logging is a possible future assessment item, not a confirmed finding. The framework helped separate identity, integrity, privacy and availability concerns. I prioritized controls protecting personal data and account access, while retaining lower-risk configuration findings for remediation.

## Part B – Security Testing

Manual tests were performed using the website and Postman; automated checks used npm audit and ZAP 2.17.1 in Safe Mode / Manual Explore. The following table describes the observed workflow and evidence without claiming unperformed tests.

| Test / method | Expected and observed result | Evidence |
| --- | --- | --- |
| 01. SQL injection-style email input, browser login form | Invalid input rejected. Browser email validation blocked submission; backend SQL protection not established. MongoDB is NoSQL. | Fig. 1 |
| 02-A. Invalid email string, Postman login request | Expected rejection; HTTP 400, Email and password required. | Fig. 2 |
| 02-B. Array instead of password string, Postman | Expected rejection; HTTP 400, same response. These two input tests do not prove comprehensive NoSQL injection resistance. | Fig. 3 |
| 03-A/B. HTML markup in Dashboard Name and Bio; save changes | Expected rejection; both fields displayed validation errors. These are HTML-input checks related to XSS, not proof that all scripts or output contexts are safe. | Figs. 4–5 |
| 04-A/B. Missing and invalid CSRF headers, Postman login | Expected HTTP 403; both returned 403, Invalid CSRF token. Other endpoints were not independently tested. | Figs. 6–7 |
| 05-A. Direct Dashboard navigation after logout | Expected login redirect or authentication rejection; observed Nginx 404, inconclusive for authentication. Version exposed. | Fig. 8 |
| 05-B. Profile API without authentication, Postman | Expected HTTP 401; observed 401, Authentication required. No user data returned. | Fig. 9 |
| 06. Chrome DevTools Application > Cookies | Both accessToken and portfolio.sid showed HttpOnly, Secure and SameSite=Lax. Session invalidation/replay was not verified. | Fig. 10 |
| 07. npm audit in frontend directory | Original audit reported 5 moderate findings. Backend audit not performed in Phase 4. | Fig. 11 |
| 08. ZAP passive scan while browsing project | 12 alert categories in the session; potential findings require confirmation by URL and response. | Fig. 12 |

Manual testing showed how actual inputs and authentication controls behave. Automated testing identified dependency and HTTP response issues not obvious during ordinary browsing. The tests complement each other: neither a successful manual check nor a passive scan provides complete coverage.

## Part C – Vulnerability Fixes

| Finding / severity | Remediation and validation | Status |
| --- | --- | --- |
| Frontend dependencies / Moderate | CPRG312_Phase3: five moderate findings; npm audit fix did not clear them. npm ls identified minimatch 9.0.9 under @vue/test-utils via js-beautify/editorconfig/glob. npm audit --omit=dev returned zero. A force update was attempted; its final outcome was not documented. | Open / original directory |
| semver ReDoS / Moderate | In separate CPRG-312-A checkout, npm audit showed one moderate semver finding. npm audit fix changed four packages and reported zero findings (Fig. 13). Build and deployment verification not supplied. | Audit remediation verified in this checkout |
| Nginx version disclosure / Low | Set server_tokens off in nginx.conf. After reload, the 404 page displayed nginx rather than the version/OS label (Figs. 14–15). | Error-page mitigation verified |
| Missing CSP / Medium | Added a baseline CSP covering frame-ancestors, object-src and base-uri. The missing-header category was not reported in the later ZAP session; other CSP alerts remain. | Partial |
| Missing anti-clickjacking / Medium | Added X-Frame-Options: DENY; later session did not list the original missing-header alert. | Improved; scope limited |
| Missing content-type protection / Low | Added X-Content-Type-Options: nosniff; later session did not list the original missing-header alert. | Improved; scope limited |
| Missing HSTS / Low | Added Strict-Transport-Security: max-age=86400. Retest still reported missing and duplicate entries. | Partial |
| Potential known Nginx vulnerabilities / High scanner alert | Version-based alert was no longer listed after hiding the version. Ubuntu backported fixes/package patch status not verified. Hiding the version is not patching. | Unverified |
| Timestamp disclosure / Low; sensitive URL information and cache-control alerts / Informational | Review individual affected responses and remove unnecessary sensitive data or adjust cache policy as appropriate. No specific fix verified. | Open / review |

The Nginx header configuration is shown in Figure 16. A later ZAP passive session (Figure 17) showed 10 categories instead of 12. These are session-level alert counts; the initial session included incidental third-party browser traffic and equal coverage was not verified.

| Severity | Initial session | Later session |
| --- | --- | --- |
| High | 1 | 0 |
| Medium | 2 | 4 |
| Low | 4 | 2 |
| Informational | 5 | 4 |
| Total categories | 12 | 10 |

Remaining ZAP alerts: CSP missing directive with no fallback, wildcard directive, script-src unsafe-inline, style-src unsafe-inline, missing HSTS and multiple HSTS entries. Informational alerts include authentication request, modern web application, cache-control review and session management response. The initial missing CSP, anti-clickjacking, version disclosure and nosniff alerts were no longer listed. This is evidence of improvement, not proof of complete remediation.

## AI assistance and verification

| Prompt (translated or summarized) | AI guidance | Evidence / evaluation |
| --- | --- | --- |
| “npm audit fix still has vulnerabilities” | Inspect dependency tree, distinguish development from production dependencies, avoid unnecessary forced upgrades. | npm ls and npm audit --omit=dev were run; original five findings remain unverified. |
| “I ran force; can I roll back?” | Review dependency files and restore only known committed dependency versions if needed; test after updates. | A later separate checkout reported zero findings after normal audit fix. Rollback and build results were not evidenced. |
| “Continue” (Nginx version disclosure) | Use server_tokens off, validate configuration and reload. | Saved config and 404 retest demonstrate reduced disclosure. |
| “Continue” (HTTP security headers) | Add basic CSP, clickjacking, HSTS and MIME protections; retest and watch for duplicate headers. | Configuration and ZAP retest supplied; remaining CSP/HSTS findings show limitations. |

I used the guidance as a starting point and checked it against the actual screenshots and audit output. The changes were limited to dependency maintenance and server configuration. The final report does not claim changes or verification that were not demonstrated.

## Part D – Ethical Responsibilities of Security Professionals

Security testing must have authorization and a defined scope. I limited the documented manual checks to the project and used ZAP Safe Mode / passive analysis rather than active scanning or denial-of-service testing. The browser generated incidental third-party traffic, which is not treated as a project vulnerability or authorization to test those services. I used test accounts and avoided accessing other users’ data. Security findings should be disclosed privately to the project owner or maintainer, with minimal evidence and reasonable time to address them.

The main ethical issue was protecting personal information and authentication credentials during documentation. Screenshots used in this report have sensitive values masked where visible. Passwords, cookies, CSRF tokens, encryption keys and database connection strings should never be committed. If a real credential is exposed, invalidate or rotate it. Evidence should be retained only as needed for the assignment and shared through approved channels.

## Legal Implications of Security Testing

In Alberta, the Personal Information Protection Act (PIPA) is the private-sector privacy framework for provincially regulated organizations [2]. PIPEDA is the federal private-sector privacy law for commercial activities; it may apply to commercial personal information crossing provincial or national borders, even where a substantially similar provincial law applies [3]. As this is an educational project, the exact applicability depends on how and by whom the application is operated; these laws are relevant privacy benchmarks, not a claim of certified compliance.

Canada’s Criminal Code section 342.1 addresses unauthorized use of computers in specified circumstances [4]. Testing must remain within the owner’s permission and not extend to unrelated systems. Data minimization, consent where required, reasonable safeguards, restricted access, limited retention and appropriate incident reporting are important. If this application is used beyond coursework, a privacy notice should describe collection, purpose, retention, hosting/service providers and contact information. A real incident should be assessed against applicable breach notification duties.

I learned that authorization and data handling are as important as technical testing. The passive approach reduced disruption risk, but incidental browser requests and visible credentials demonstrate why scope and evidence review matter. This documentation records the process; it does not prove legal compliance.

## Part E – Testing Tools

| Tool | Purpose |
| --- | --- |
| diagrams.net (draw.io) | Created the threat model and STRIDE table. |
| Google Chrome and Developer Tools | Checked form validation, error pages and cookie security attributes. |
| Postman | Checked request validation, CSRF rejection and protected API authentication. |
| npm audit / npm ls / npm outdated | Identified known dependency findings and inspected dependency relationships. |
| OWASP ZAP 2.17.1 | Passive HTTP analysis in Safe Mode before and after mitigation. |
| VS Code, PowerShell, SSH / Vim | Reviewed dependency output and edited Nginx configuration. |
| ChatGPT | Assisted with threat classification, remediation options and report drafting; actual evidence was supplied by the student. |

## Lessons Learned and Future Improvements

The most useful lesson was that browser validation is not the same as server-side enforcement. HTTP status codes also matter: a 404 can be a routing issue rather than proof of access control. Passive scanning complements manual tests and helps identify missing security headers. A dependency update may change compatibility, and a clean audit in one checkout does not automatically establish that another checkout or deployed application is clean.

Future work: verify the original frontend dependency findings and audit backend packages; run build/unit and functional regression tests; confirm the installed Ubuntu Nginx security patch level; review the TLS 1.0/1.1 configuration, strengthen CSP without breaking functionality, consolidate HSTS and verify all relevant HTTPS responses; fix direct SPA navigation; test RBAC, session invalidation and other protected endpoints in an authorized test environment. Review logging, redaction and data retention. Repeat passive testing with the same defined scope and compare affected URLs. No additional remediation is claimed for these items.

## Attributions and References

[1] OWASP Threat Modeling Cheat Sheet. https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html

[2] Government of Alberta: Personal Information Protection Act. https://www.alberta.ca/personal-information-protection-act

[3] Office of the Privacy Commissioner of Canada: PIPEDA requirements in brief. https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/pipeda_brief/

[4] Justice Laws Website: Criminal Code, s. 342.1. https://laws-lois.justice.gc.ca/eng/acts/C-46/section-342.1.html

[5] npm documentation: npm audit. https://docs.npmjs.com/cli/commands/npm-audit/

[6] ZAP documentation: Passive Scanner. https://www.zaproxy.org/docs/desktop/addons/passive-scanner/

[7] ZAP documentation: Modes. https://www.zaproxy.org/docs/desktop/start/features/modes/

[8] Nginx documentation: HTTP Core Module (server_tokens). https://nginx.org/en/docs/http/ngx_http_core_module.html

[9] Nginx documentation: HTTP Headers Module. https://nginx.org/en/docs/http/ngx_http_headers_module.html

Primary evidence: the original Phase 3 project documentation, SAIT Phase 4 assignment instructions, student-created diagrams.net file and student-supplied test screenshots. References reviewed December 16, 2026. AI-assisted writing and remediation advice: OpenAI ChatGPT, December 2026. The student should review this draft for accuracy before submission.

## Evidence appendix

[Original threat model (draw.io)](docs/phase4/threat-model.drawio)

Diagram previews are rendered from the supplied source; the original file is unchanged.

![Threat model preview](docs/phase4/threat-model-preview.png)

![STRIDE table preview](docs/phase4/stride-table-preview.png)

### Test and remediation screenshots

**Figure 1 – SQL-like input rejected by browser**
The login form rejected the invalid email format. This is client-side evidence only.

![Figure 1: SQL-like input rejected by browser](docs/phase4/figure-01.png)

**Figure 2 – Invalid email rejected by login API**
The API returned HTTP 400; the supplied value was a string, not a numeric JSON value.

![Figure 2: Invalid email rejected by login API](docs/phase4/figure-02.png)

**Figure 3 – Invalid password data type rejected**
A password array was submitted; the API returned HTTP 400 and rejected the request.

![Figure 3: Invalid password data type rejected](docs/phase4/figure-03.png)

**Figure 4 – HTML markup rejected in Name field**
The Dashboard reported the name character restriction; the submitted markup was rejected.

![Figure 4: HTML markup rejected in Name field](docs/phase4/figure-04.png)

**Figure 5 – HTML markup rejected in Bio field**
The Dashboard reported the biography character restriction; the submitted markup was rejected.

![Figure 5: HTML markup rejected in Bio field](docs/phase4/figure-05.png)

**Figure 6 – Missing CSRF token rejected**
The CSRF header was disabled; the login request returned HTTP 403 with Invalid CSRF token.

![Figure 6: Missing CSRF token rejected](docs/phase4/figure-06.png)

**Figure 7 – Invalid CSRF token rejected**
The modified token was rejected with HTTP 403. Token values are redacted.

![Figure 7: Invalid CSRF token rejected](docs/phase4/figure-07.png)

**Figure 8 – Dashboard direct navigation and version disclosure**
Nginx returned HTTP 404 and exposed its version and operating-system label. Authentication was not established by this result.

![Figure 8: Dashboard direct navigation and version disclosure](docs/phase4/figure-08.png)

**Figure 9 – Unauthenticated profile API request rejected**
The protected API returned HTTP 401 and Authentication required.

![Figure 9: Unauthenticated profile API request rejected](docs/phase4/figure-09.png)

**Figure 10 – Authentication and session cookie attributes**
Both observed cookies had HttpOnly, Secure and SameSite=Lax. Cookie values are redacted.

![Figure 10: Authentication and session cookie attributes](docs/phase4/figure-10.png)

**Figure 11 – Frontend dependency audit in CPRG312_Phase3**
Five moderate-severity findings were reported in the original working directory.

![Figure 11: Frontend dependency audit in CPRG312_Phase3](docs/phase4/figure-11.png)

**Figure 12 – Initial ZAP passive scan**
Twelve alert categories appeared in the session; some traffic was from other domains.

![Figure 12: Initial ZAP passive scan](docs/phase4/figure-12.png)

**Figure 13 – Dependency remediation in CPRG-312-A**
One moderate semver ReDoS finding was followed by npm audit fix and zero reported findings; this is a different working directory.

![Figure 13: Dependency remediation in CPRG-312-A](docs/phase4/figure-13.png)

**Figure 14 – Nginx version-disclosure mitigation**
The server_tokens off directive was saved in nginx.conf.

![Figure 14: Nginx version-disclosure mitigation](docs/phase4/figure-14.png)

**Figure 15 – Nginx version-disclosure retest**
The error page now displays nginx without a version or OS label.

![Figure 15: Nginx version-disclosure retest](docs/phase4/figure-15.png)

**Figure 16 – HTTP security headers configuration**
Four header directives were added to a server block.

![Figure 16: HTTP security headers configuration](docs/phase4/figure-16.png)

**Figure 17 – ZAP passive retest**
Ten alert categories remained; several earlier alerts were no longer listed, but CSP and HSTS findings remain.

![Figure 17: ZAP passive retest](docs/phase4/figure-17.png)
