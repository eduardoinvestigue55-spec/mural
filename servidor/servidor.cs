#:sdk Microsoft.NET.Sdk.Web
// Servidor só para testar no PC: dotnet run servidor/servidor.cs
using Microsoft.Extensions.FileProviders;
using Microsoft.AspNetCore.StaticFiles;
var pasta = Path.GetFullPath(args.FirstOrDefault() ?? (Directory.Exists("docs") ? "docs" : "../docs"));
var app = WebApplication.CreateBuilder().Build();
var tipos = new FileExtensionContentTypeProvider();
tipos.Mappings[".webmanifest"] = "application/manifest+json";
tipos.Mappings[".mjs"] = "text/javascript";
var arquivos = new PhysicalFileProvider(pasta);
app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = arquivos });
app.UseStaticFiles(new StaticFileOptions { FileProvider = arquivos, ContentTypeProvider = tipos, ServeUnknownFileTypes = true,
    OnPrepareResponse = c => c.Context.Response.Headers.CacheControl = "no-store" });
app.Run("http://127.0.0.1:8123");
