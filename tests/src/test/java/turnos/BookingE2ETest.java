package turnos;

import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;

import com.microsoft.playwright.*;
import com.microsoft.playwright.options.SelectOption;
import org.junit.jupiter.api.*;

class BookingE2ETest {
  static final String URL = System.getenv().getOrDefault("APP_URL", "http://localhost:3000");
  static Playwright playwright;
  static Browser browser;
  Page page;

  @BeforeAll
  static void open() {
    playwright = Playwright.create();
    browser = playwright.chromium().launch();
  }

  @AfterAll
  static void close() {
    playwright.close();
  }

  @BeforeEach
  void newPage() {
    page = browser.newPage();
  }

  @AfterEach
  void closePage() {
    page.close();
  }

  @Test
  void clienteReservaUnTurno() {
    page.navigate(URL);
    page.getByTestId("service").selectOption(new SelectOption().setIndex(1));
    page.getByTestId("professional").selectOption(new SelectOption().setIndex(1));
    page.getByTestId("day").fill(ApiTest.futureWednesday());
    page.getByTestId("slot").first().click();
    page.getByTestId("name").fill("Test QA");
    page.getByTestId("phone").fill("11 5555 5555");
    page.getByText("Reservar", new Page.GetByTextOptions().setExact(true)).click();
    assertThat(page.getByTestId("message")).hasText("¡Turno confirmado!");
  }

  @Test
  void loginIncorrectoMuestraError() {
    page.navigate(URL + "/admin");
    page.getByTestId("email").fill("nadie@example.com");
    page.getByTestId("password").fill("incorrecta");
    page.getByText("Entrar").click();
    assertThat(page.getByTestId("message")).hasText("Email o contraseña incorrectos.");
  }
}
