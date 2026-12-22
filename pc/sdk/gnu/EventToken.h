// só para compilar com zig/mingw, que não traz este cabeçalho do SDK do Windows
#pragma once
typedef struct EventRegistrationToken { __int64 value; } EventRegistrationToken;
