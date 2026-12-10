export default function LoginPage() {
  return (
    <div className="min-h-[1024px] flex flex-col lg:grid lg:grid-cols-12 bg-gradient-to-br from-brand-crimson to-brand-plum lg:bg-none lg:bg-light-surface dark:lg:bg-dark-surface">
      
      {/* Panel izquierdo / Cabecera móvil con identidad de marca */}
      <aside className="relative flex flex-col justify-between px-6 pt-8 pb-8 text-light-on-primary lg:col-span-5 lg:bg-gradient-to-br lg:from-brand-crimson lg:to-brand-plum lg:p-12">
        {/* Marca superior */}
        <header className="flex items-center justify-between gap-4">
          {/* Logo e identidad */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-light-surface-container-lowest/15 border border-light-on-primary/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px] text-light-on-primary" aria-hidden="true">loyalty</span>
            </div>
            <div className="flex flex-col">
              <span data-design-text-token="title-md" className="font-headline text-title-md text-light-on-primary">Tarjetas de Sellos</span>
              <span data-design-text-token="label-md" className="font-label text-label-md text-light-on-primary/80">Recompensas por visitas</span>
            </div>
          </div>

          {/* Botón soporte y theme toggle */}
          <div className="flex items-center gap-2">
            <button type="button" id="theme-toggle-btn" aria-label="Cambiar a modo oscuro" aria-pressed="false" className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-lowest/15 hover:bg-light-surface-container-lowest/25 text-light-on-primary transition-colors duration-state-change">
              <span id="theme-toggle-icon" className="material-symbols-outlined text-[18px]" aria-hidden="true">dark_mode</span>
            </button>

            <a href="https://wa.me/50373308795?text=Hola%2C%20necesito%20asistencia%20t%C3%A9cnica%20para%20iniciar%20sesi%C3%B3n" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-lowest/15 hover:bg-light-surface-container-lowest/25 text-light-on-primary transition-colors duration-state-change ease-state-change lg:hidden">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">support_agent</span>
              <span data-design-text-token="label-md" className="font-label text-label-md">Soporte</span>
            </a>
          </div>
        </header>

        {/* Mensaje móvil y tablet */}
        <div className="mt-7 lg:hidden">
          <h1 data-design-text-token="headline-lg-mobile" className="font-headline text-headline-lg-mobile text-light-on-primary text-balance">
            Bienvenido de vuelta
          </h1>
          <p data-design-text-token="body-md" className="font-body text-body-md text-light-on-primary/85 mt-1.5 text-pretty max-w-prose">
            Ingresa con tu correo electrónico y contraseña para acceder a tu cuenta.
          </p>
        </div>

        {/* Vista previa de tarjeta y propuesta de valor (solo escritorio) */}
        <div className="hidden lg:flex lg:flex-col lg:gap-8 my-auto py-8">
          <div className="flex flex-col gap-3">
            <h1 data-design-text-token="display-lg" className="font-headline text-display-lg text-light-on-primary text-balance">
              Fideliza clientes sin apps ni complicaciones.
            </h1>
            <p data-design-text-token="body-lg" className="font-body text-body-lg text-light-on-primary/85 text-pretty max-w-prose">
              Un solo acceso para clientes, dueños y administración. Gestiona tarjetas de sellos y visitas desde cualquier dispositivo.
            </p>
          </div>

          {/* Tarjeta de muestra estilo billetera */}
          <div className="bg-light-surface-container-lowest/10 border border-light-on-primary/20 rounded-xl p-6 flex flex-col gap-5 max-w-md shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">coffee</span>
                </div>
                <div className="flex flex-col">
                  <span data-design-text-token="title-md" className="font-headline text-title-md text-light-on-primary">Café El Mirador</span>
                  <span data-design-text-token="label-md" className="font-label text-label-md text-light-on-primary/75">Programa de fidelidad</span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-lowest/20 text-light-on-primary">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">verified</span>
                <span data-design-text-token="label-md" className="font-label text-label-md tabular-nums">6 / 8 sellos</span>
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              <div className="h-10 rounded-md bg-light-surface-container-lowest text-light-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]"  aria-hidden="true">check_circle</span>
              </div>
              <div className="h-10 rounded-md bg-light-surface-container-lowest text-light-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]"  aria-hidden="true">check_circle</span>
              </div>
              <div className="h-10 rounded-md bg-light-surface-container-lowest text-light-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]"  aria-hidden="true">check_circle</span>
              </div>
              <div className="h-10 rounded-md bg-light-surface-container-lowest text-light-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]"  aria-hidden="true">check_circle</span>
              </div>
              <div className="h-10 rounded-md bg-light-surface-container-lowest text-light-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]"  aria-hidden="true">check_circle</span>
              </div>
              <div className="h-10 rounded-md bg-light-surface-container-lowest text-light-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]"  aria-hidden="true">check_circle</span>
              </div>
              <div className="h-10 rounded-md border border-dashed border-light-on-primary/40 flex items-center justify-center text-light-on-primary/60">
                <span data-design-text-token="mono-md" className="font-mono text-mono-md tabular-nums">7</span>
              </div>
              <div className="h-10 rounded-md border border-dashed border-light-on-primary/40 flex items-center justify-center text-light-on-primary/80">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">redeem</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Panel principal de inicio de sesión */}
      <main className="flex-1 flex flex-col justify-between bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-t-2xl px-6 pt-7 pb-8 shadow-2xl md:flex-none md:w-full md:max-w-lg md:mx-auto md:my-auto md:rounded-2xl md:p-8 lg:col-span-7 lg:max-w-none lg:min-h-[1024px] lg:rounded-none lg:shadow-none lg:bg-light-surface dark:lg:bg-dark-surface lg:justify-center lg:items-center lg:p-12" data-stitch-vh="lg:min-h-[1024px]===lg:min-h-screen">
        <div className="w-full max-w-md mx-auto flex flex-col gap-6 lg:bg-light-surface-container-lowest dark:lg:bg-dark-surface-container-low lg:p-8 lg:rounded-2xl lg:shadow-lg lg:border lg:border-light-outline-variant/40 dark:lg:border-dark-outline-variant/40">
          {/* Encabezado del formulario */}
          <div className="flex flex-col gap-1">
            <h2 data-design-text-token="headline-md" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Iniciar sesión
            </h2>
            <p data-design-text-token="body-md" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Ingresa con tu correo electrónico y contraseña para continuar.
            </p>
          </div>

          {/* Formulario unificado de acceso */}
          <form id="login-form" className="flex flex-col gap-5">
            {/* Campo: Correo electrónico */}
            <label data-component-id="input-field-icon" data-component-type="input-field" data-component-variant="with-icon" className="flex flex-col gap-1.5 w-full">
              <span data-design-text-token="label-md" className="font-label text-label-md text-light-primary dark:text-dark-primary">Correo electrónico</span>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 pointer-events-none" aria-hidden="true">mail</span>
                <input type="email" id="identity-input" placeholder="correo@ejemplo.com" inputMode="email" autoComplete="email" aria-describedby="identity-hint" className="w-full pl-11 pr-4 py-3 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/60 dark:placeholder:text-dark-on-surface-variant/60 focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/20 focus:outline-none transition-colors duration-state-change ease-state-change" />
              </div>
              <span id="identity-hint" data-design-text-token="body-md" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                El sistema detecta automáticamente si entras como cliente, negocio o admin.
              </span>
            </label>

            {/* Campo: Contraseña */}
            <label data-component-id="input-field-icon" data-component-type="input-field" data-component-variant="with-icon" className="flex flex-col gap-1.5 w-full">
              <span data-design-text-token="label-md" className="font-label text-label-md text-light-primary dark:text-dark-primary">Contraseña</span>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 pointer-events-none" aria-hidden="true">lock</span>
                <input type="password" id="secret-input" placeholder="••••••••" autoComplete="current-password" aria-describedby="secret-hint" className="w-full pl-11 pr-12 py-3 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/60 dark:placeholder:text-dark-on-surface-variant/60 focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/20 focus:outline-none transition-colors duration-state-change ease-state-change tabular-nums" />
                {/* Botón mostrar/ocultar contraseña */}
                <button id="toggle-secret-btn" data-component-id="button-icon" data-component-type="button" data-component-variant="icon" type="button" aria-label="Mostrar contraseña" className="absolute right-1.5 inline-flex items-center justify-center w-10 h-10 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change">
                  <span id="toggle-secret-icon" className="material-symbols-outlined text-[20px]" aria-hidden="true">visibility</span>
                </button>
              </div>
              <span id="secret-hint" data-design-text-token="body-md" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ingresa la contraseña asociada a tu cuenta.
              </span>
            </label>

            {/* Mensaje de estado al enviar */}
            <div id="login-feedback" className="hidden rounded-lg p-3.5 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[20px] text-whatsapp-green dark:text-dark-tertiary" aria-hidden="true">check_circle</span>
              <span id="login-feedback-text" data-design-text-token="body-md" className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                Verificando credenciales...
              </span>
            </div>

            {/* Botón principal */}
            <button id="submit-btn" data-component-id="button-primary" data-component-type="button" data-component-variant="primary" type="submit" className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-brand-crimson to-brand-plum text-light-on-primary shadow-md hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 active:scale-[0.98] transition-transform duration-state-change ease-state-change">
              <span id="submit-btn-text" data-design-text-token="label-lg" className="font-label text-label-lg">Iniciar sesión</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
            </button>
          </form>

          {/* Separador y asistencia al cliente */}
          <div className="flex flex-col gap-3 pt-4 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
            <span data-design-text-token="body-md" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
              ¿Necesitas ayuda para ingresar o recuperar tu acceso?
            </span>

            <a href="https://wa.me/50373308795?text=Hola%2C%20necesito%20asistencia%20t%C3%A9cnica%20con%20mi%20cuenta" target="_blank" rel="noopener noreferrer" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change">
              <span className="material-symbols-outlined text-[18px] text-whatsapp-green dark:text-dark-tertiary" aria-hidden="true">support_agent</span>
              <span data-design-text-token="label-lg" className="font-label text-label-lg">Soporte técnico y asistencia</span>
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}