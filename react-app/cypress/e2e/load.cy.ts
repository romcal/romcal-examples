describe('Load', () => {
  const packages: string[] = Cypress.env('installedPackages');
  const installed = packages.map((pkg) => pkg.replace('@romcal/calendar.', '').replaceAll('.', '_'));

  // Keep the browser cache from hiding module requests from later intercepts.
  beforeEach(() => {
    cy.intercept({ url: '**/calendars/**', middleware: true }, (req) => {
      req.on('before:response', (res) => {
        res.headers['cache-control'] = 'no-store';
      });
    });
  });

  if (Cypress.env('requireFullInstall')) {
    it('has all declared calendar packages installed in CI', () => {
      cy.readFile('package.json').then(({ dependencies }) => {
        const declared = Object.keys(dependencies).filter((pkg) => pkg.startsWith('@romcal/calendar.'));
        expect(declared.length).to.be.greaterThan(0);
        const missing = declared.filter((pkg) => !packages.includes(pkg));
        expect(missing, 'Missing calendar packages').to.deep.equal([]);
      });
    });
  }

  if (!installed.length) {
    it('explains why no calendar is available without requesting a module', () => {
      cy.intercept('GET', '**/calendars/**').as('calendar');
      cy.visit('/');
      cy.contains('No calendars are installed.');
      cy.get('#calendar').should('not.exist');
      cy.get('@calendar.all').should('have.length', 0);
    });
    return;
  }

  const defaultKey = installed.includes('general-roman') ? 'general-roman' : installed[0];

  it('offers only installed calendars and opens the default', () => {
    cy.visit('/');
    cy.get('#calendar option').should((options) => {
      expect(options.toArray().map((option) => option.getAttribute('value'))).to.deep.equal(installed);
    });
    cy.get('#calendar').should('have.value', defaultKey);
    cy.get('.date-in-month-1').should('exist');
  });

  it('does not request an unavailable calendar from a direct link', () => {
    cy.intercept('GET', '**/calendars/**').as('calendar');
    cy.visit('/#/calendar/fr/missing-calendar/2026/9');
    cy.contains('This calendar is unavailable.');
    cy.get('@calendar.all').should('have.length', 0);
    cy.contains('Open the default calendar').click();
    cy.location('hash').should('eq', `#/calendar/fr/${defaultKey}/2026/9`);
    cy.get('.date-in-month-1').should('exist');
  });

  it('accepts regional locale links and loads only the requested translation', () => {
    cy.intercept('GET', '**/calendars/**').as('calendar');
    cy.visit(`/#/calendar/en-GB/${defaultKey}/2026/9`);
    cy.location('hash').should('eq', `#/calendar/en-gb/${defaultKey}/2026/9`);
    cy.get('#locale').should('have.value', 'en-gb');
    cy.get('.date-in-month-1').should('exist');
    cy.get('@calendar.all').should('have.length', 1);
    cy.get('@calendar').its('request.url').should('include', '/en-gb.js');
  });

  it('offers a valid locale when both parts of a link are unavailable', () => {
    cy.visit('/#/calendar/unknown/missing-calendar/2026/9');
    cy.contains('Open the default calendar').click();
    cy.location('hash').should('eq', `#/calendar/en/${defaultKey}/2026/9`);
    cy.get('.date-in-month-1').should('exist');
  });

  it('returns home through the logo without leaving the app', () => {
    cy.visit(`/#/calendar/en-IE/${defaultKey}/2026/9`);
    cy.get('#locale').should('have.value', 'en-ie');
    cy.get('img[alt="Romcal"]').should('have.prop', 'naturalWidth').and('be.greaterThan', 0);
    cy.document().then((page) => {
      cy.get('img[alt="Romcal"]').click();
      cy.get('#locale').should('have.value', 'en');
      cy.document().should('equal', page);
    });
  });

  it('shows an error when the selected module fails to load', () => {
    cy.intercept('GET', '**/calendars/**', { statusCode: 404 }).as('missingModule');
    cy.visit(`/#/calendar/de/${defaultKey}/2026/9`);
    cy.wait('@missingModule');
    cy.get('[role="alert"]').should('contain.text', 'Could not load this calendar');
  });

  if (installed.includes('france_lille')) {
    it('loads the diocesan calendar of Lille in French', () => {
      cy.visit(`/#/calendar/fr/${defaultKey}/2026/9`);
      cy.get('#calendar').select('france_lille');
      cy.location('hash').should('eq', '#/calendar/fr/france_lille/2026/9');
      cy.contains('Saint Omer').should('exist');
    });
  }
});
