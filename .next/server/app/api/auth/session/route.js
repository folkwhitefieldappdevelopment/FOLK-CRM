/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
(() => {
var exports = {};
exports.id = "app/api/auth/session/route";
exports.ids = ["app/api/auth/session/route"];
exports.modules = {

/***/ "next/dist/compiled/next-server/app-page.runtime.dev.js":
/*!*************************************************************************!*\
  !*** external "next/dist/compiled/next-server/app-page.runtime.dev.js" ***!
  \*************************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/compiled/next-server/app-page.runtime.dev.js");

/***/ }),

/***/ "next/dist/compiled/next-server/app-route.runtime.dev.js":
/*!**************************************************************************!*\
  !*** external "next/dist/compiled/next-server/app-route.runtime.dev.js" ***!
  \**************************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/compiled/next-server/app-route.runtime.dev.js");

/***/ }),

/***/ "../app-render/after-task-async-storage.external":
/*!***********************************************************************************!*\
  !*** external "next/dist/server/app-render/after-task-async-storage.external.js" ***!
  \***********************************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/server/app-render/after-task-async-storage.external.js");

/***/ }),

/***/ "../app-render/work-async-storage.external":
/*!*****************************************************************************!*\
  !*** external "next/dist/server/app-render/work-async-storage.external.js" ***!
  \*****************************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/server/app-render/work-async-storage.external.js");

/***/ }),

/***/ "./work-unit-async-storage.external":
/*!**********************************************************************************!*\
  !*** external "next/dist/server/app-render/work-unit-async-storage.external.js" ***!
  \**********************************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/server/app-render/work-unit-async-storage.external.js");

/***/ }),

/***/ "firebase-admin/app":
/*!*************************************!*\
  !*** external "firebase-admin/app" ***!
  \*************************************/
/***/ ((module) => {

"use strict";
module.exports = import("firebase-admin/app");;

/***/ }),

/***/ "firebase-admin/auth":
/*!**************************************!*\
  !*** external "firebase-admin/auth" ***!
  \**************************************/
/***/ ((module) => {

"use strict";
module.exports = import("firebase-admin/auth");;

/***/ }),

/***/ "firebase-admin/firestore":
/*!*******************************************!*\
  !*** external "firebase-admin/firestore" ***!
  \*******************************************/
/***/ ((module) => {

"use strict";
module.exports = import("firebase-admin/firestore");;

/***/ }),

/***/ "(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader/index.js?name=app%2Fapi%2Fauth%2Fsession%2Froute&page=%2Fapi%2Fauth%2Fsession%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fauth%2Fsession%2Froute.ts&appDir=%2Fhome%2Fuser%2Fstudio%2Fsrc%2Fapp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=%2Fhome%2Fuser%2Fstudio&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!":
/*!********************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************!*\
  !*** ./node_modules/next/dist/build/webpack/loaders/next-app-loader/index.js?name=app%2Fapi%2Fauth%2Fsession%2Froute&page=%2Fapi%2Fauth%2Fsession%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fauth%2Fsession%2Froute.ts&appDir=%2Fhome%2Fuser%2Fstudio%2Fsrc%2Fapp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=%2Fhome%2Fuser%2Fstudio&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D! ***!
  \********************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************/
/***/ ((module, __webpack_exports__, __webpack_require__) => {

"use strict";
eval("__webpack_require__.a(module, async (__webpack_handle_async_dependencies__, __webpack_async_result__) => { try {\n__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   patchFetch: () => (/* binding */ patchFetch),\n/* harmony export */   routeModule: () => (/* binding */ routeModule),\n/* harmony export */   serverHooks: () => (/* binding */ serverHooks),\n/* harmony export */   workAsyncStorage: () => (/* binding */ workAsyncStorage),\n/* harmony export */   workUnitAsyncStorage: () => (/* binding */ workUnitAsyncStorage)\n/* harmony export */ });\n/* harmony import */ var next_dist_server_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! next/dist/server/route-modules/app-route/module.compiled */ \"(rsc)/./node_modules/next/dist/server/route-modules/app-route/module.compiled.js\");\n/* harmony import */ var next_dist_server_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(next_dist_server_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__);\n/* harmony import */ var next_dist_server_route_kind__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! next/dist/server/route-kind */ \"(rsc)/./node_modules/next/dist/server/route-kind.js\");\n/* harmony import */ var next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! next/dist/server/lib/patch-fetch */ \"(rsc)/./node_modules/next/dist/server/lib/patch-fetch.js\");\n/* harmony import */ var next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2___default = /*#__PURE__*/__webpack_require__.n(next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__);\n/* harmony import */ var _home_user_studio_src_app_api_auth_session_route_ts__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! ./src/app/api/auth/session/route.ts */ \"(rsc)/./src/app/api/auth/session/route.ts\");\nvar __webpack_async_dependencies__ = __webpack_handle_async_dependencies__([_home_user_studio_src_app_api_auth_session_route_ts__WEBPACK_IMPORTED_MODULE_3__]);\n_home_user_studio_src_app_api_auth_session_route_ts__WEBPACK_IMPORTED_MODULE_3__ = (__webpack_async_dependencies__.then ? (await __webpack_async_dependencies__)() : __webpack_async_dependencies__)[0];\n\n\n\n\n// We inject the nextConfigOutput here so that we can use them in the route\n// module.\nconst nextConfigOutput = \"\"\nconst routeModule = new next_dist_server_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__.AppRouteRouteModule({\n    definition: {\n        kind: next_dist_server_route_kind__WEBPACK_IMPORTED_MODULE_1__.RouteKind.APP_ROUTE,\n        page: \"/api/auth/session/route\",\n        pathname: \"/api/auth/session\",\n        filename: \"route\",\n        bundlePath: \"app/api/auth/session/route\"\n    },\n    resolvedPagePath: \"/home/user/studio/src/app/api/auth/session/route.ts\",\n    nextConfigOutput,\n    userland: _home_user_studio_src_app_api_auth_session_route_ts__WEBPACK_IMPORTED_MODULE_3__\n});\n// Pull out the exports that we need to expose from the module. This should\n// be eliminated when we've moved the other routes to the new format. These\n// are used to hook into the route.\nconst { workAsyncStorage, workUnitAsyncStorage, serverHooks } = routeModule;\nfunction patchFetch() {\n    return (0,next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__.patchFetch)({\n        workAsyncStorage,\n        workUnitAsyncStorage\n    });\n}\n\n\n//# sourceMappingURL=app-route.js.map\n__webpack_async_result__();\n} catch(e) { __webpack_async_result__(e); } });//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHJzYykvLi9ub2RlX21vZHVsZXMvbmV4dC9kaXN0L2J1aWxkL3dlYnBhY2svbG9hZGVycy9uZXh0LWFwcC1sb2FkZXIvaW5kZXguanM/bmFtZT1hcHAlMkZhcGklMkZhdXRoJTJGc2Vzc2lvbiUyRnJvdXRlJnBhZ2U9JTJGYXBpJTJGYXV0aCUyRnNlc3Npb24lMkZyb3V0ZSZhcHBQYXRocz0mcGFnZVBhdGg9cHJpdmF0ZS1uZXh0LWFwcC1kaXIlMkZhcGklMkZhdXRoJTJGc2Vzc2lvbiUyRnJvdXRlLnRzJmFwcERpcj0lMkZob21lJTJGdXNlciUyRnN0dWRpbyUyRnNyYyUyRmFwcCZwYWdlRXh0ZW5zaW9ucz10c3gmcGFnZUV4dGVuc2lvbnM9dHMmcGFnZUV4dGVuc2lvbnM9anN4JnBhZ2VFeHRlbnNpb25zPWpzJnJvb3REaXI9JTJGaG9tZSUyRnVzZXIlMkZzdHVkaW8maXNEZXY9dHJ1ZSZ0c2NvbmZpZ1BhdGg9dHNjb25maWcuanNvbiZiYXNlUGF0aD0mYXNzZXRQcmVmaXg9Jm5leHRDb25maWdPdXRwdXQ9JnByZWZlcnJlZFJlZ2lvbj0mbWlkZGxld2FyZUNvbmZpZz1lMzAlM0QhIiwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQStGO0FBQ3ZDO0FBQ3FCO0FBQ0c7QUFDaEY7QUFDQTtBQUNBO0FBQ0Esd0JBQXdCLHlHQUFtQjtBQUMzQztBQUNBLGNBQWMsa0VBQVM7QUFDdkI7QUFDQTtBQUNBO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7QUFDQTtBQUNBLFlBQVk7QUFDWixDQUFDO0FBQ0Q7QUFDQTtBQUNBO0FBQ0EsUUFBUSxzREFBc0Q7QUFDOUQ7QUFDQSxXQUFXLDRFQUFXO0FBQ3RCO0FBQ0E7QUFDQSxLQUFLO0FBQ0w7QUFDMEY7O0FBRTFGLHFDIiwic291cmNlcyI6WyIiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgQXBwUm91dGVSb3V0ZU1vZHVsZSB9IGZyb20gXCJuZXh0L2Rpc3Qvc2VydmVyL3JvdXRlLW1vZHVsZXMvYXBwLXJvdXRlL21vZHVsZS5jb21waWxlZFwiO1xuaW1wb3J0IHsgUm91dGVLaW5kIH0gZnJvbSBcIm5leHQvZGlzdC9zZXJ2ZXIvcm91dGUta2luZFwiO1xuaW1wb3J0IHsgcGF0Y2hGZXRjaCBhcyBfcGF0Y2hGZXRjaCB9IGZyb20gXCJuZXh0L2Rpc3Qvc2VydmVyL2xpYi9wYXRjaC1mZXRjaFwiO1xuaW1wb3J0ICogYXMgdXNlcmxhbmQgZnJvbSBcIi9ob21lL3VzZXIvc3R1ZGlvL3NyYy9hcHAvYXBpL2F1dGgvc2Vzc2lvbi9yb3V0ZS50c1wiO1xuLy8gV2UgaW5qZWN0IHRoZSBuZXh0Q29uZmlnT3V0cHV0IGhlcmUgc28gdGhhdCB3ZSBjYW4gdXNlIHRoZW0gaW4gdGhlIHJvdXRlXG4vLyBtb2R1bGUuXG5jb25zdCBuZXh0Q29uZmlnT3V0cHV0ID0gXCJcIlxuY29uc3Qgcm91dGVNb2R1bGUgPSBuZXcgQXBwUm91dGVSb3V0ZU1vZHVsZSh7XG4gICAgZGVmaW5pdGlvbjoge1xuICAgICAgICBraW5kOiBSb3V0ZUtpbmQuQVBQX1JPVVRFLFxuICAgICAgICBwYWdlOiBcIi9hcGkvYXV0aC9zZXNzaW9uL3JvdXRlXCIsXG4gICAgICAgIHBhdGhuYW1lOiBcIi9hcGkvYXV0aC9zZXNzaW9uXCIsXG4gICAgICAgIGZpbGVuYW1lOiBcInJvdXRlXCIsXG4gICAgICAgIGJ1bmRsZVBhdGg6IFwiYXBwL2FwaS9hdXRoL3Nlc3Npb24vcm91dGVcIlxuICAgIH0sXG4gICAgcmVzb2x2ZWRQYWdlUGF0aDogXCIvaG9tZS91c2VyL3N0dWRpby9zcmMvYXBwL2FwaS9hdXRoL3Nlc3Npb24vcm91dGUudHNcIixcbiAgICBuZXh0Q29uZmlnT3V0cHV0LFxuICAgIHVzZXJsYW5kXG59KTtcbi8vIFB1bGwgb3V0IHRoZSBleHBvcnRzIHRoYXQgd2UgbmVlZCB0byBleHBvc2UgZnJvbSB0aGUgbW9kdWxlLiBUaGlzIHNob3VsZFxuLy8gYmUgZWxpbWluYXRlZCB3aGVuIHdlJ3ZlIG1vdmVkIHRoZSBvdGhlciByb3V0ZXMgdG8gdGhlIG5ldyBmb3JtYXQuIFRoZXNlXG4vLyBhcmUgdXNlZCB0byBob29rIGludG8gdGhlIHJvdXRlLlxuY29uc3QgeyB3b3JrQXN5bmNTdG9yYWdlLCB3b3JrVW5pdEFzeW5jU3RvcmFnZSwgc2VydmVySG9va3MgfSA9IHJvdXRlTW9kdWxlO1xuZnVuY3Rpb24gcGF0Y2hGZXRjaCgpIHtcbiAgICByZXR1cm4gX3BhdGNoRmV0Y2goe1xuICAgICAgICB3b3JrQXN5bmNTdG9yYWdlLFxuICAgICAgICB3b3JrVW5pdEFzeW5jU3RvcmFnZVxuICAgIH0pO1xufVxuZXhwb3J0IHsgcm91dGVNb2R1bGUsIHdvcmtBc3luY1N0b3JhZ2UsIHdvcmtVbml0QXN5bmNTdG9yYWdlLCBzZXJ2ZXJIb29rcywgcGF0Y2hGZXRjaCwgIH07XG5cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWFwcC1yb3V0ZS5qcy5tYXAiXSwibmFtZXMiOltdLCJpZ25vcmVMaXN0IjpbXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader/index.js?name=app%2Fapi%2Fauth%2Fsession%2Froute&page=%2Fapi%2Fauth%2Fsession%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fauth%2Fsession%2Froute.ts&appDir=%2Fhome%2Fuser%2Fstudio%2Fsrc%2Fapp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=%2Fhome%2Fuser%2Fstudio&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!\n");

/***/ }),

/***/ "(rsc)/./node_modules/next/dist/build/webpack/loaders/next-flight-client-entry-loader.js?server=true!":
/*!******************************************************************************************************!*\
  !*** ./node_modules/next/dist/build/webpack/loaders/next-flight-client-entry-loader.js?server=true! ***!
  \******************************************************************************************************/
/***/ (() => {



/***/ }),

/***/ "(ssr)/./node_modules/next/dist/build/webpack/loaders/next-flight-client-entry-loader.js?server=true!":
/*!******************************************************************************************************!*\
  !*** ./node_modules/next/dist/build/webpack/loaders/next-flight-client-entry-loader.js?server=true! ***!
  \******************************************************************************************************/
/***/ (() => {



/***/ }),

/***/ "(rsc)/./src/app/api/auth/session/route.ts":
/*!*******************************************!*\
  !*** ./src/app/api/auth/session/route.ts ***!
  \*******************************************/
/***/ ((module, __webpack_exports__, __webpack_require__) => {

"use strict";
eval("__webpack_require__.a(module, async (__webpack_handle_async_dependencies__, __webpack_async_result__) => { try {\n__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   DELETE: () => (/* binding */ DELETE),\n/* harmony export */   POST: () => (/* binding */ POST)\n/* harmony export */ });\n/* harmony import */ var next_server__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! next/server */ \"(rsc)/./node_modules/next/dist/api/server.js\");\n/* harmony import */ var _lib_firebase_admin__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! @/lib/firebase-admin */ \"(rsc)/./src/lib/firebase-admin.ts\");\nvar __webpack_async_dependencies__ = __webpack_handle_async_dependencies__([_lib_firebase_admin__WEBPACK_IMPORTED_MODULE_1__]);\n_lib_firebase_admin__WEBPACK_IMPORTED_MODULE_1__ = (__webpack_async_dependencies__.then ? (await __webpack_async_dependencies__)() : __webpack_async_dependencies__)[0];\n\n\n// 5 days\nconst expiresIn = 60 * 60 * 24 * 5 * 1000;\nasync function POST(request) {\n    const { idToken } = await request.json();\n    if (!idToken) {\n        return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n            error: 'ID token is required'\n        }, {\n            status: 400\n        });\n    }\n    try {\n        const auth = (0,_lib_firebase_admin__WEBPACK_IMPORTED_MODULE_1__.getAdminAuth)();\n        const sessionCookie = await auth.createSessionCookie(idToken, {\n            expiresIn\n        });\n        const response = next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n            status: 'success'\n        });\n        response.cookies.set('__session', sessionCookie, {\n            maxAge: expiresIn / 1000,\n            httpOnly: true,\n            secure: \"development\" === 'production',\n            path: '/',\n            sameSite: 'lax'\n        });\n        return response;\n    } catch (error) {\n        console.error('Error creating session cookie:', error);\n        return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n            error: 'Failed to create session'\n        }, {\n            status: 401\n        });\n    }\n}\nasync function DELETE(request) {\n    try {\n        const response = next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n            status: 'success'\n        });\n        response.cookies.delete('__session');\n        return response;\n    } catch (error) {\n        console.error(\"Failed to clear session\", error);\n        return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n            error: \"Failed to clear session\"\n        }, {\n            status: 500\n        });\n    }\n}\n\n__webpack_async_result__();\n} catch(e) { __webpack_async_result__(e); } });//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHJzYykvLi9zcmMvYXBwL2FwaS9hdXRoL3Nlc3Npb24vcm91dGUudHMiLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7OztBQUE2RDtBQUNUO0FBRXBELFNBQVM7QUFDVCxNQUFNRSxZQUFZLEtBQUssS0FBSyxLQUFLLElBQUk7QUFFOUIsZUFBZUMsS0FBS0MsT0FBb0I7SUFDN0MsTUFBTSxFQUFFQyxPQUFPLEVBQUUsR0FBRyxNQUFNRCxRQUFRRSxJQUFJO0lBRXRDLElBQUksQ0FBQ0QsU0FBUztRQUNaLE9BQU9MLHFEQUFZQSxDQUFDTSxJQUFJLENBQUM7WUFBRUMsT0FBTztRQUF1QixHQUFHO1lBQUVDLFFBQVE7UUFBSTtJQUM1RTtJQUVBLElBQUk7UUFDRixNQUFNQyxPQUFPUixpRUFBWUE7UUFDekIsTUFBTVMsZ0JBQWdCLE1BQU1ELEtBQUtFLG1CQUFtQixDQUFDTixTQUFTO1lBQUVIO1FBQVU7UUFFMUUsTUFBTVUsV0FBV1oscURBQVlBLENBQUNNLElBQUksQ0FBQztZQUFFRSxRQUFRO1FBQVU7UUFDdkRJLFNBQVNDLE9BQU8sQ0FBQ0MsR0FBRyxDQUFDLGFBQWFKLGVBQWU7WUFDL0NLLFFBQVFiLFlBQVk7WUFDcEJjLFVBQVU7WUFDVkMsUUFBUUMsa0JBQXlCO1lBQ2pDQyxNQUFNO1lBQ05DLFVBQVU7UUFDWjtRQUVBLE9BQU9SO0lBQ1QsRUFBRSxPQUFPTCxPQUFPO1FBQ2RjLFFBQVFkLEtBQUssQ0FBQyxrQ0FBa0NBO1FBQ2hELE9BQU9QLHFEQUFZQSxDQUFDTSxJQUFJLENBQUM7WUFBRUMsT0FBTztRQUEyQixHQUFHO1lBQUVDLFFBQVE7UUFBSTtJQUNoRjtBQUNGO0FBRU8sZUFBZWMsT0FBT2xCLE9BQW9CO0lBQzdDLElBQUk7UUFDQSxNQUFNUSxXQUFXWixxREFBWUEsQ0FBQ00sSUFBSSxDQUFDO1lBQUVFLFFBQVE7UUFBVTtRQUN2REksU0FBU0MsT0FBTyxDQUFDVSxNQUFNLENBQUM7UUFDeEIsT0FBT1g7SUFDWCxFQUFFLE9BQU1MLE9BQU87UUFDWGMsUUFBUWQsS0FBSyxDQUFDLDJCQUEyQkE7UUFDekMsT0FBT1AscURBQVlBLENBQUNNLElBQUksQ0FBQztZQUFFQyxPQUFPO1FBQTBCLEdBQUc7WUFBRUMsUUFBUTtRQUFJO0lBQ2pGO0FBQ0oiLCJzb3VyY2VzIjpbIi9ob21lL3VzZXIvc3R1ZGlvL3NyYy9hcHAvYXBpL2F1dGgvc2Vzc2lvbi9yb3V0ZS50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBOZXh0UmVzcG9uc2UsIHR5cGUgTmV4dFJlcXVlc3QgfSBmcm9tICduZXh0L3NlcnZlcic7XG5pbXBvcnQgeyBnZXRBZG1pbkF1dGggfSBmcm9tICdAL2xpYi9maXJlYmFzZS1hZG1pbic7XG5cbi8vIDUgZGF5c1xuY29uc3QgZXhwaXJlc0luID0gNjAgKiA2MCAqIDI0ICogNSAqIDEwMDA7XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBQT1NUKHJlcXVlc3Q6IE5leHRSZXF1ZXN0KSB7XG4gIGNvbnN0IHsgaWRUb2tlbiB9ID0gYXdhaXQgcmVxdWVzdC5qc29uKCk7XG5cbiAgaWYgKCFpZFRva2VuKSB7XG4gICAgcmV0dXJuIE5leHRSZXNwb25zZS5qc29uKHsgZXJyb3I6ICdJRCB0b2tlbiBpcyByZXF1aXJlZCcgfSwgeyBzdGF0dXM6IDQwMCB9KTtcbiAgfVxuXG4gIHRyeSB7XG4gICAgY29uc3QgYXV0aCA9IGdldEFkbWluQXV0aCgpO1xuICAgIGNvbnN0IHNlc3Npb25Db29raWUgPSBhd2FpdCBhdXRoLmNyZWF0ZVNlc3Npb25Db29raWUoaWRUb2tlbiwgeyBleHBpcmVzSW4gfSk7XG4gICAgXG4gICAgY29uc3QgcmVzcG9uc2UgPSBOZXh0UmVzcG9uc2UuanNvbih7IHN0YXR1czogJ3N1Y2Nlc3MnIH0pO1xuICAgIHJlc3BvbnNlLmNvb2tpZXMuc2V0KCdfX3Nlc3Npb24nLCBzZXNzaW9uQ29va2llLCB7XG4gICAgICBtYXhBZ2U6IGV4cGlyZXNJbiAvIDEwMDAsIC8vIG1heEFnZSBpcyBpbiBzZWNvbmRzXG4gICAgICBodHRwT25seTogdHJ1ZSxcbiAgICAgIHNlY3VyZTogcHJvY2Vzcy5lbnYuTk9ERV9FTlYgPT09ICdwcm9kdWN0aW9uJyxcbiAgICAgIHBhdGg6ICcvJyxcbiAgICAgIHNhbWVTaXRlOiAnbGF4JyxcbiAgICB9KTtcblxuICAgIHJldHVybiByZXNwb25zZTtcbiAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICBjb25zb2xlLmVycm9yKCdFcnJvciBjcmVhdGluZyBzZXNzaW9uIGNvb2tpZTonLCBlcnJvcik7XG4gICAgcmV0dXJuIE5leHRSZXNwb25zZS5qc29uKHsgZXJyb3I6ICdGYWlsZWQgdG8gY3JlYXRlIHNlc3Npb24nIH0sIHsgc3RhdHVzOiA0MDEgfSk7XG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIERFTEVURShyZXF1ZXN0OiBOZXh0UmVxdWVzdCkge1xuICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHJlc3BvbnNlID0gTmV4dFJlc3BvbnNlLmpzb24oeyBzdGF0dXM6ICdzdWNjZXNzJyB9KTtcbiAgICAgICAgcmVzcG9uc2UuY29va2llcy5kZWxldGUoJ19fc2Vzc2lvbicpO1xuICAgICAgICByZXR1cm4gcmVzcG9uc2U7XG4gICAgfSBjYXRjaChlcnJvcikge1xuICAgICAgICBjb25zb2xlLmVycm9yKFwiRmFpbGVkIHRvIGNsZWFyIHNlc3Npb25cIiwgZXJyb3IpO1xuICAgICAgICByZXR1cm4gTmV4dFJlc3BvbnNlLmpzb24oeyBlcnJvcjogXCJGYWlsZWQgdG8gY2xlYXIgc2Vzc2lvblwiIH0sIHsgc3RhdHVzOiA1MDAgfSk7XG4gICAgfVxufVxuIl0sIm5hbWVzIjpbIk5leHRSZXNwb25zZSIsImdldEFkbWluQXV0aCIsImV4cGlyZXNJbiIsIlBPU1QiLCJyZXF1ZXN0IiwiaWRUb2tlbiIsImpzb24iLCJlcnJvciIsInN0YXR1cyIsImF1dGgiLCJzZXNzaW9uQ29va2llIiwiY3JlYXRlU2Vzc2lvbkNvb2tpZSIsInJlc3BvbnNlIiwiY29va2llcyIsInNldCIsIm1heEFnZSIsImh0dHBPbmx5Iiwic2VjdXJlIiwicHJvY2VzcyIsInBhdGgiLCJzYW1lU2l0ZSIsImNvbnNvbGUiLCJERUxFVEUiLCJkZWxldGUiXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZVJvb3QiOiIifQ==\n//# sourceURL=webpack-internal:///(rsc)/./src/app/api/auth/session/route.ts\n");

/***/ }),

/***/ "(rsc)/./src/lib/firebase-admin.ts":
/*!***********************************!*\
  !*** ./src/lib/firebase-admin.ts ***!
  \***********************************/
/***/ ((module, __webpack_exports__, __webpack_require__) => {

"use strict";
eval("__webpack_require__.a(module, async (__webpack_handle_async_dependencies__, __webpack_async_result__) => { try {\n__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   getAdminAuth: () => (/* binding */ getAdminAuth),\n/* harmony export */   getAdminDb: () => (/* binding */ getAdminDb)\n/* harmony export */ });\n/* harmony import */ var firebase_admin_app__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! firebase-admin/app */ \"firebase-admin/app\");\n/* harmony import */ var firebase_admin_auth__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! firebase-admin/auth */ \"firebase-admin/auth\");\n/* harmony import */ var firebase_admin_firestore__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! firebase-admin/firestore */ \"firebase-admin/firestore\");\nvar __webpack_async_dependencies__ = __webpack_handle_async_dependencies__([firebase_admin_app__WEBPACK_IMPORTED_MODULE_0__, firebase_admin_auth__WEBPACK_IMPORTED_MODULE_1__, firebase_admin_firestore__WEBPACK_IMPORTED_MODULE_2__]);\n([firebase_admin_app__WEBPACK_IMPORTED_MODULE_0__, firebase_admin_auth__WEBPACK_IMPORTED_MODULE_1__, firebase_admin_firestore__WEBPACK_IMPORTED_MODULE_2__] = __webpack_async_dependencies__.then ? (await __webpack_async_dependencies__)() : __webpack_async_dependencies__);\n\n\n\n/**\n * Modular Firebase Admin initialization.\n * Safe for use in Next.js Server Actions and API Routes.\n */ const projectId = \"spiritual-gemv1-39818720-c204b\" || 0;\nconst clientEmail = process.env.FIREBASE_CLIENT_EMAIL;\nconst privateKey = process.env.FIREBASE_PRIVATE_KEY;\nfunction initializeAdmin() {\n    // Check if any app is already initialized\n    const apps = (0,firebase_admin_app__WEBPACK_IMPORTED_MODULE_0__.getApps)();\n    if (apps.length > 0) {\n        return apps[0];\n    }\n    // If credentials are missing, we can't initialize\n    if (!clientEmail || !privateKey) {\n        return null;\n    }\n    try {\n        // Clean up the private key for resilient parsing\n        let formattedKey = privateKey;\n        if (formattedKey.startsWith('\"') && formattedKey.endsWith('\"')) {\n            formattedKey = formattedKey.substring(1, formattedKey.length - 1);\n        }\n        // Replace escaped newlines with actual newline characters\n        formattedKey = formattedKey.replace(/\\\\n/g, '\\n');\n        return (0,firebase_admin_app__WEBPACK_IMPORTED_MODULE_0__.initializeApp)({\n            credential: (0,firebase_admin_app__WEBPACK_IMPORTED_MODULE_0__.cert)({\n                projectId,\n                clientEmail,\n                privateKey: formattedKey\n            })\n        });\n    } catch (error) {\n        console.error('Firebase Admin initialization error:', error.message);\n        return null;\n    }\n}\n// Initialize the singleton instance\nconst app = initializeAdmin();\n/**\n * Returns the Auth service if initialized, otherwise throws a descriptive error.\n */ const getAdminAuth = ()=>{\n    if (!app) {\n        throw new Error(\"Firebase Admin SDK is not properly initialized. Check your environment variables (FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY).\");\n    }\n    return (0,firebase_admin_auth__WEBPACK_IMPORTED_MODULE_1__.getAuth)(app);\n};\n/**\n * Returns the Firestore service if initialized, otherwise throws a descriptive error.\n */ const getAdminDb = ()=>{\n    if (!app) {\n        throw new Error(\"Firebase Admin SDK is not properly initialized. Check your environment variables.\");\n    }\n    return (0,firebase_admin_firestore__WEBPACK_IMPORTED_MODULE_2__.getFirestore)(app);\n};\n\n__webpack_async_result__();\n} catch(e) { __webpack_async_result__(e); } });//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHJzYykvLi9zcmMvbGliL2ZpcmViYXNlLWFkbWluLnRzIiwibWFwcGluZ3MiOiI7Ozs7Ozs7Ozs7O0FBQW9GO0FBQ3RDO0FBQ1U7QUFFeEQ7OztDQUdDLEdBRUQsTUFBTUssWUFBWUMsZ0NBQTJDLElBQUksQ0FBZ0M7QUFDakcsTUFBTUcsY0FBY0gsUUFBUUMsR0FBRyxDQUFDRyxxQkFBcUI7QUFDckQsTUFBTUMsYUFBYUwsUUFBUUMsR0FBRyxDQUFDSyxvQkFBb0I7QUFFbkQsU0FBU0M7SUFDUCwwQ0FBMEM7SUFDMUMsTUFBTUMsT0FBT2IsMkRBQU9BO0lBQ3BCLElBQUlhLEtBQUtDLE1BQU0sR0FBRyxHQUFHO1FBQ25CLE9BQU9ELElBQUksQ0FBQyxFQUFFO0lBQ2hCO0lBRUEsa0RBQWtEO0lBQ2xELElBQUksQ0FBQ0wsZUFBZSxDQUFDRSxZQUFZO1FBQy9CLE9BQU87SUFDVDtJQUVBLElBQUk7UUFDRixpREFBaUQ7UUFDakQsSUFBSUssZUFBZUw7UUFDbkIsSUFBSUssYUFBYUMsVUFBVSxDQUFDLFFBQVFELGFBQWFFLFFBQVEsQ0FBQyxNQUFNO1lBQzlERixlQUFlQSxhQUFhRyxTQUFTLENBQUMsR0FBR0gsYUFBYUQsTUFBTSxHQUFHO1FBQ2pFO1FBQ0EsMERBQTBEO1FBQzFEQyxlQUFlQSxhQUFhSSxPQUFPLENBQUMsUUFBUTtRQUU1QyxPQUFPcEIsaUVBQWFBLENBQUM7WUFDbkJxQixZQUFZbkIsd0RBQUlBLENBQUM7Z0JBQ2ZHO2dCQUNBSTtnQkFDQUUsWUFBWUs7WUFDZDtRQUNGO0lBQ0YsRUFBRSxPQUFPTSxPQUFZO1FBQ25CQyxRQUFRRCxLQUFLLENBQUMsd0NBQXdDQSxNQUFNRSxPQUFPO1FBQ25FLE9BQU87SUFDVDtBQUNGO0FBRUEsb0NBQW9DO0FBQ3BDLE1BQU1DLE1BQU1aO0FBRVo7O0NBRUMsR0FDTSxNQUFNYSxlQUFlO0lBQzFCLElBQUksQ0FBQ0QsS0FBSztRQUNSLE1BQU0sSUFBSUUsTUFBTTtJQUNsQjtJQUNBLE9BQU94Qiw0REFBT0EsQ0FBQ3NCO0FBQ2pCLEVBQUU7QUFFRjs7Q0FFQyxHQUNNLE1BQU1HLGFBQWE7SUFDeEIsSUFBSSxDQUFDSCxLQUFLO1FBQ1IsTUFBTSxJQUFJRSxNQUFNO0lBQ2xCO0lBQ0EsT0FBT3ZCLHNFQUFZQSxDQUFDcUI7QUFDdEIsRUFBRSIsInNvdXJjZXMiOlsiL2hvbWUvdXNlci9zdHVkaW8vc3JjL2xpYi9maXJlYmFzZS1hZG1pbi50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBpbml0aWFsaXplQXBwLCBnZXRBcHBzLCBnZXRBcHAsIGNlcnQsIHR5cGUgQXBwIH0gZnJvbSAnZmlyZWJhc2UtYWRtaW4vYXBwJztcbmltcG9ydCB7IGdldEF1dGggfSBmcm9tICdmaXJlYmFzZS1hZG1pbi9hdXRoJztcbmltcG9ydCB7IGdldEZpcmVzdG9yZSB9IGZyb20gJ2ZpcmViYXNlLWFkbWluL2ZpcmVzdG9yZSc7XG5cbi8qKlxuICogTW9kdWxhciBGaXJlYmFzZSBBZG1pbiBpbml0aWFsaXphdGlvbi5cbiAqIFNhZmUgZm9yIHVzZSBpbiBOZXh0LmpzIFNlcnZlciBBY3Rpb25zIGFuZCBBUEkgUm91dGVzLlxuICovXG5cbmNvbnN0IHByb2plY3RJZCA9IHByb2Nlc3MuZW52Lk5FWFRfUFVCTElDX0ZJUkVCQVNFX1BST0pFQ1RfSUQgfHwgXCJzcGlyaXR1YWwtZ2VtdjEtMzk4MTg3MjAtYzIwNGJcIjtcbmNvbnN0IGNsaWVudEVtYWlsID0gcHJvY2Vzcy5lbnYuRklSRUJBU0VfQ0xJRU5UX0VNQUlMO1xuY29uc3QgcHJpdmF0ZUtleSA9IHByb2Nlc3MuZW52LkZJUkVCQVNFX1BSSVZBVEVfS0VZO1xuXG5mdW5jdGlvbiBpbml0aWFsaXplQWRtaW4oKTogQXBwIHwgbnVsbCB7XG4gIC8vIENoZWNrIGlmIGFueSBhcHAgaXMgYWxyZWFkeSBpbml0aWFsaXplZFxuICBjb25zdCBhcHBzID0gZ2V0QXBwcygpO1xuICBpZiAoYXBwcy5sZW5ndGggPiAwKSB7XG4gICAgcmV0dXJuIGFwcHNbMF07XG4gIH1cblxuICAvLyBJZiBjcmVkZW50aWFscyBhcmUgbWlzc2luZywgd2UgY2FuJ3QgaW5pdGlhbGl6ZVxuICBpZiAoIWNsaWVudEVtYWlsIHx8ICFwcml2YXRlS2V5KSB7XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICB0cnkge1xuICAgIC8vIENsZWFuIHVwIHRoZSBwcml2YXRlIGtleSBmb3IgcmVzaWxpZW50IHBhcnNpbmdcbiAgICBsZXQgZm9ybWF0dGVkS2V5ID0gcHJpdmF0ZUtleTtcbiAgICBpZiAoZm9ybWF0dGVkS2V5LnN0YXJ0c1dpdGgoJ1wiJykgJiYgZm9ybWF0dGVkS2V5LmVuZHNXaXRoKCdcIicpKSB7XG4gICAgICBmb3JtYXR0ZWRLZXkgPSBmb3JtYXR0ZWRLZXkuc3Vic3RyaW5nKDEsIGZvcm1hdHRlZEtleS5sZW5ndGggLSAxKTtcbiAgICB9XG4gICAgLy8gUmVwbGFjZSBlc2NhcGVkIG5ld2xpbmVzIHdpdGggYWN0dWFsIG5ld2xpbmUgY2hhcmFjdGVyc1xuICAgIGZvcm1hdHRlZEtleSA9IGZvcm1hdHRlZEtleS5yZXBsYWNlKC9cXFxcbi9nLCAnXFxuJyk7XG5cbiAgICByZXR1cm4gaW5pdGlhbGl6ZUFwcCh7XG4gICAgICBjcmVkZW50aWFsOiBjZXJ0KHtcbiAgICAgICAgcHJvamVjdElkLFxuICAgICAgICBjbGllbnRFbWFpbCxcbiAgICAgICAgcHJpdmF0ZUtleTogZm9ybWF0dGVkS2V5LFxuICAgICAgfSksXG4gICAgfSk7XG4gIH0gY2F0Y2ggKGVycm9yOiBhbnkpIHtcbiAgICBjb25zb2xlLmVycm9yKCdGaXJlYmFzZSBBZG1pbiBpbml0aWFsaXphdGlvbiBlcnJvcjonLCBlcnJvci5tZXNzYWdlKTtcbiAgICByZXR1cm4gbnVsbDtcbiAgfVxufVxuXG4vLyBJbml0aWFsaXplIHRoZSBzaW5nbGV0b24gaW5zdGFuY2VcbmNvbnN0IGFwcCA9IGluaXRpYWxpemVBZG1pbigpO1xuXG4vKipcbiAqIFJldHVybnMgdGhlIEF1dGggc2VydmljZSBpZiBpbml0aWFsaXplZCwgb3RoZXJ3aXNlIHRocm93cyBhIGRlc2NyaXB0aXZlIGVycm9yLlxuICovXG5leHBvcnQgY29uc3QgZ2V0QWRtaW5BdXRoID0gKCkgPT4ge1xuICBpZiAoIWFwcCkge1xuICAgIHRocm93IG5ldyBFcnJvcihcIkZpcmViYXNlIEFkbWluIFNESyBpcyBub3QgcHJvcGVybHkgaW5pdGlhbGl6ZWQuIENoZWNrIHlvdXIgZW52aXJvbm1lbnQgdmFyaWFibGVzIChGSVJFQkFTRV9DTElFTlRfRU1BSUwgYW5kIEZJUkVCQVNFX1BSSVZBVEVfS0VZKS5cIik7XG4gIH1cbiAgcmV0dXJuIGdldEF1dGgoYXBwKTtcbn07XG5cbi8qKlxuICogUmV0dXJucyB0aGUgRmlyZXN0b3JlIHNlcnZpY2UgaWYgaW5pdGlhbGl6ZWQsIG90aGVyd2lzZSB0aHJvd3MgYSBkZXNjcmlwdGl2ZSBlcnJvci5cbiAqL1xuZXhwb3J0IGNvbnN0IGdldEFkbWluRGIgPSAoKSA9PiB7XG4gIGlmICghYXBwKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKFwiRmlyZWJhc2UgQWRtaW4gU0RLIGlzIG5vdCBwcm9wZXJseSBpbml0aWFsaXplZC4gQ2hlY2sgeW91ciBlbnZpcm9ubWVudCB2YXJpYWJsZXMuXCIpO1xuICB9XG4gIHJldHVybiBnZXRGaXJlc3RvcmUoYXBwKTtcbn07XG4iXSwibmFtZXMiOlsiaW5pdGlhbGl6ZUFwcCIsImdldEFwcHMiLCJjZXJ0IiwiZ2V0QXV0aCIsImdldEZpcmVzdG9yZSIsInByb2plY3RJZCIsInByb2Nlc3MiLCJlbnYiLCJORVhUX1BVQkxJQ19GSVJFQkFTRV9QUk9KRUNUX0lEIiwiY2xpZW50RW1haWwiLCJGSVJFQkFTRV9DTElFTlRfRU1BSUwiLCJwcml2YXRlS2V5IiwiRklSRUJBU0VfUFJJVkFURV9LRVkiLCJpbml0aWFsaXplQWRtaW4iLCJhcHBzIiwibGVuZ3RoIiwiZm9ybWF0dGVkS2V5Iiwic3RhcnRzV2l0aCIsImVuZHNXaXRoIiwic3Vic3RyaW5nIiwicmVwbGFjZSIsImNyZWRlbnRpYWwiLCJlcnJvciIsImNvbnNvbGUiLCJtZXNzYWdlIiwiYXBwIiwiZ2V0QWRtaW5BdXRoIiwiRXJyb3IiLCJnZXRBZG1pbkRiIl0sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VSb290IjoiIn0=\n//# sourceURL=webpack-internal:///(rsc)/./src/lib/firebase-admin.ts\n");

/***/ })

};
;

// load runtime
var __webpack_require__ = require("../../../../webpack-runtime.js");
__webpack_require__.C(exports);
var __webpack_exec__ = (moduleId) => (__webpack_require__(__webpack_require__.s = moduleId))
var __webpack_exports__ = __webpack_require__.X(0, ["vendor-chunks/next","vendor-chunks/@opentelemetry"], () => (__webpack_exec__("(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader/index.js?name=app%2Fapi%2Fauth%2Fsession%2Froute&page=%2Fapi%2Fauth%2Fsession%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fauth%2Fsession%2Froute.ts&appDir=%2Fhome%2Fuser%2Fstudio%2Fsrc%2Fapp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=%2Fhome%2Fuser%2Fstudio&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!")));
module.exports = __webpack_exports__;

})();