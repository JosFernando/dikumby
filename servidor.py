"""Alternativa ao servidor.mjs para quem tem Python em vez de Node. So para jogar sozinho: os amigos e o telemovel precisam do Node."""
import functools, http.server, os, re, sys, webbrowser
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.bin': 'application/octet-stream', '.webp': 'image/webp', '.jpg': 'image/jpeg'}
    def log_message(self, *a): pass
    # A morada sem nome de pagina da a versao certa: telemovel ou computador
    def translate_path(self, path):
        if path.split('?')[0] == '/':
            a = self.headers.get('User-Agent', ''); n = 'telemovel.html' if re.search(r'Android|iPhone|iPod|iPad|Mobile', a) else 'index.html' if 'Macintosh' in a else 'computador.html'
            if os.path.exists(os.path.join(self.directory, n)): return os.path.join(self.directory, n)
        return super().translate_path(path)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); super().end_headers()
raiz = os.path.dirname(os.path.abspath(__file__))
for porta in range(8123, 8160):
    try: s = http.server.ThreadingHTTPServer(('127.0.0.1', porta), functools.partial(H, directory=raiz)); break
    except OSError: continue
print(f'\n  Dikumby esta a correr em http://127.0.0.1:{porta}/\n  Fecha esta janela para terminar.\n'); sys.stdout.flush()
if '--sem-navegador' not in sys.argv: webbrowser.open(f'http://127.0.0.1:{porta}/')
try: s.serve_forever()
except KeyboardInterrupt: pass
