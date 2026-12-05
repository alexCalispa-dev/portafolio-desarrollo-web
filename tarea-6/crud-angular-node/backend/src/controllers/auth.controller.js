/** Capa HTTP del login: lee la petición, llama al servicio y arma la respuesta. */
export class AuthController {
  /** @param {{ authService: object, sessionManager: object }} deps */
  constructor({ authService, sessionManager }) {
    this.authService = authService;
    this.sessionManager = sessionManager;
  }

  /** GET /api/auth/csrf — entrega el token (la cookie XSRF-TOKEN ya se envió). */
  csrf = (req, res) => {
    res.json({ csrfToken: req.session.csrf });
  };

  /** POST /api/auth/login */
  login = async (req, res) => {
    const { email, password } = req.body ?? {};
    const usuario = await this.authService.login(
      typeof email === 'string' ? email.trim() : '',
      typeof password === 'string' ? password : '',
    );
    const csrfToken = await this.sessionManager.login(req, res, usuario);   // ID de sesión y token nuevos
    res.json({ user: usuario, csrfToken });
  };

  /** POST /api/auth/logout */
  logout = async (req, res) => {
    await this.sessionManager.logout(req, res);
    res.json({ message: 'Sesión cerrada' });
  };

  /** GET /api/auth/me — datos del usuario con sesión activa. */
  me = (req, res) => {
    const user = req.session.user;
    req.session.user = { ...user, esAdminPrincipal: this.authService.isAdminPrincipal(user) };
    res.json({ user: req.session.user });
  };
}
