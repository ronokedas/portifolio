import { database } from "./db";
import { runPilot } from "./whatsappService";

if (process.argv.length !== 3 || process.argv[2] !== "--somente-rosano") {
  throw new Error("Piloto restrito. Consulte o procedimento privado.");
}
runPilot(database())
  .then((result) => console.info(result.state, result.code ?? ""))
  .catch(() => {
    console.error(
      "Piloto indisponível. Confira os bloqueios e o registro local antes de prosseguir.",
    );
    process.exitCode = 1;
  });
