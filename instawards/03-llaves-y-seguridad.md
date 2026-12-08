# Llaves y seguridad

## Roles

| Rol | Cuenta | Puede | No puede |
|---|---|---|---|
| Curador | multifirma 2 de 3 | crear y cancelar preguntas | pronosticar, votar, cambiar sellos o resultados, elegir comité |
| Miembro del comité (3) | cuenta propia de cada persona | votar un resultado | resolver solo, pronosticar |
| Revelador | cuenta operativa sin rol en el contrato | pagar comisiones de `reveal` y `score` | nada que otra cuenta no pueda |
| Agente de IA | cuenta propia | pronosticar | crear, votar |
| Pronosticador | su wallet | sellar y revelar | modificar sellos |

El contrato reconoce al agente solo como un pronosticador más: no tiene permisos especiales que quitarle.

## Escenarios

| Qué pasa | Efecto | Respuesta |
|---|---|---|
| 1 firma del curador comprometida | ninguno | quitar el firmante con las otras 2 |
| 2 firmas del curador | crea preguntas, cancela las abiertas, toma la cuenta | desplegar un contrato nuevo y publicar el aviso |
| 1 miembro del comité | un voto; no resuelve | ese miembro rota su firmante; la dirección no cambia |
| 2 miembros del comité | pueden fijar resultados falsos, visibles en el ledger | desplegar un contrato nuevo |
| Sin quórum al vencer el plazo | `expire`: INVALID, nadie puntúa | ninguna |
| Cuenta reveladora | gasta su XLM de prueba | reemplazarla |
| Servidor de praev | puede no revelar | el autor revela con su recibo; el contador lo muestra |
| Servidor de praev antes del cierre | ve las tesis que guarda | límite actual, se mantiene |

## Curador multifirma

Comandos con las opciones comprobadas en `stellar` 30.0.1. **No ejecutados:** es la validación del día 1.

Primero los firmantes y **al final** los umbrales. Si fijas los umbrales antes, la cuenta queda bloqueada.

```bash
stellar tx new set-options --source-account curator-v2 --network testnet \
  --signer <G_FIRMANTE_2> --signer-weight 1

stellar tx new set-options --source-account curator-v2 --network testnet \
  --signer <G_FIRMANTE_3> --signer-weight 1

stellar tx new set-options --source-account curator-v2 --network testnet \
  --master-weight 1 --low-threshold 2 --med-threshold 2 --high-threshold 2
```

Invocar el contrato con dos firmas, usando la cuenta multifirma como origen:

```bash
stellar contract invoke --contract-id <C...> --source-account curator-v2 \
  --network testnet --build-only -- create_question <args> \
| stellar tx simulate --source-account curator-v2 --network testnet \
| stellar tx sign --sign-with-key curator-v2 --network testnet \
| stellar tx sign --sign-with-key curator-s2 --network testnet \
| stellar tx send --network testnet
```

Comprobar:
- Con dos firmas: éxito, con hash.
- Con una firma: rechazada al enviar. Guardar la salida; no esperes un hash en el ledger.
- Con una firma, intentar bajar un umbral: rechazada.

## Reglas

- Ninguna semilla en el repo, en logs ni en estos documentos.
- Los miembros externos generan su propia llave; solo entregan la dirección pública.
- Las llaves actuales de curador, resolvedor y agente no se usan como wallet del premio.
- Una cuenta multifirma complica el panel de operación: crear preguntas pasa a requerir dos firmas.
