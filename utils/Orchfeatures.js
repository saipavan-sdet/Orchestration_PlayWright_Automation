export default class Orchfeatures {
  constructor(page) {
    this.page = page;
  }

  // Dashboard button locator
  DashboardButton() {
    return this.page.getByRole('button', { name: 'Dashboard' });
  }

  ApiRegistrationButton() {
    return this.page.getByRole('button', { name: 'API Registration' });
  }

  OrchestrationsButton() {
    return this.page.getByRole('button', { name: 'Orchestrations' });
  }

  TemplatesButton() {
    return this.page.locator("div.styles_panel_btn_txt__QJtOp:has-text('Templates')");
  }

  ProfileButton() {
    return this.page.getByRole('button', { name: 'Profile' });
  }

  SettingsButton() {
    return this.page.getByRole('button', { name: 'Settings' });
  }
}
