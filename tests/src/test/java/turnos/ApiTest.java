package turnos;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;

import io.restassured.RestAssured;
import io.restassured.specification.RequestSpecification;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

/** Ejecutar contra un proyecto de Supabase de PRUEBAS: crea turnos reales. */
class ApiTest {
  static final String KEY = System.getenv("SUPABASE_ANON_KEY");
  static String professionalId;
  static String serviceId;

  @BeforeAll
  static void setup() {
    RestAssured.baseURI = System.getenv("SUPABASE_URL") + "/rest/v1";
    professionalId = api().get("/professionals?select=id&limit=1").then().statusCode(200).extract().path("[0].id");
    serviceId = api().get("/services?select=id&name=eq.Corte").then().statusCode(200).extract().path("[0].id");
  }

  static RequestSpecification api() {
    return given().header("apikey", KEY).header("Authorization", "Bearer " + KEY).contentType("application/json");
  }

  /** Un miércoles lejano y al azar, para no chocar con corridas anteriores. */
  static String futureWednesday() {
    LocalDate d = LocalDate.now(ZoneId.of("America/Argentina/Buenos_Aires"))
        .plusWeeks(ThreadLocalRandom.current().nextInt(10, 500));
    while (d.getDayOfWeek() != DayOfWeek.WEDNESDAY) d = d.plusDays(1);
    return d.toString();
  }

  static Map<String, String> appointment(String startsAt, String phone) {
    return Map.of("professional_id", professionalId, "service_id", serviceId,
        "client_name", "Test QA", "client_phone", phone, "starts_at", startsAt);
  }

  @Test
  void rechazaTurnoSuperpuesto() {
    String day = futureWednesday();
    api().body(appointment(day + "T10:00:00-03:00", "11 5555 5555"))
        .post("/appointments").then().statusCode(201);
    api().body(appointment(day + "T10:15:00-03:00", "11 5555 5555"))
        .post("/appointments").then().statusCode(400).body("message", containsString("sin_superposicion"));
  }

  @Test
  void rechazaTurnoEnElPasado() {
    api().body(appointment("2020-01-08T10:00:00-03:00", "11 5555 5555"))
        .post("/appointments").then().statusCode(400).body("message", containsString("TURNO_EN_EL_PASADO"));
  }

  @Test
  void rechazaTurnoFueraDeHorario() {
    api().body(appointment(futureWednesday() + "T13:00:00-03:00", "11 5555 5555"))
        .post("/appointments").then().statusCode(400).body("message", containsString("FUERA_DE_HORARIO"));
  }

  @Test
  void rechazaTelefonoInvalido() {
    api().body(appointment(futureWednesday() + "T11:00:00-03:00", "abc"))
        .post("/appointments").then().statusCode(400).body("message", containsString("client_phone"));
  }

  @Test
  void anonimoNoPuedeVerLaAgenda() {
    api().get("/appointments").then().statusCode(401);
  }
}
