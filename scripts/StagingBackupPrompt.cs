using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

// Janela local de operação: não guarda senhas, não envia dados a outro projeto.
internal static class StagingBackupPrompt
{
    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length == 3 && args[0] == "--test-transport") return TestTransport(Path.GetFullPath(args[1]), Path.GetFullPath(args[2]));
        if (args.Length != 3) return 2;
        string root = Path.GetFullPath(args[0]);
        string node = Path.GetFullPath(args[1]);
        string stateFile = Path.GetFullPath(args[2]);
        if (!stateFile.StartsWith(Path.Combine(root, "tmp.local") + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) return 2;
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new BackupForm(root, node, stateFile));
        return 0;
    }

    private static string Quote(string argument)
    {
        if (argument.IndexOf('"') >= 0 || argument.IndexOf('\n') >= 0 || argument.EndsWith("\\")) throw new InvalidOperationException("Caminho de execução inválido.");
        return "\"" + argument + "\"";
    }

    private static ProcessStartInfo StartInfo(string root, string node, string script)
    {
        return new ProcessStartInfo {
            FileName = node, Arguments = Quote(script), WorkingDirectory = root,
            UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true,
            StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
        };
    }

    private static void SendCredentials(Process process, string database, string archive)
    {
        string payload = new JavaScriptSerializer().Serialize(new Dictionary<string, string> {
            {"dbPassword", database}, {"archivePassword", archive}
        });
        byte[] bytes = new UTF8Encoding(false).GetBytes(payload + "\n");
        try { process.StandardInput.BaseStream.Write(bytes, 0, bytes.Length); process.StandardInput.BaseStream.Flush(); }
        finally { Array.Clear(bytes, 0, bytes.Length); process.StandardInput.Close(); }
    }

    private static int TestTransport(string root, string node)
    {
        using (var worker = new Process { StartInfo = StartInfo(root, node, Path.Combine(root, "tests", "fixtures", "backup-transport.mjs")) })
        {
            worker.Start();
            SendCredentials(worker, "fictício-banco-ç", "fictício-arquivo-🔒");
            if (!worker.WaitForExit(10000)) { worker.Kill(); return 3; }
            return worker.ExitCode;
        }
    }

    private sealed class BackupForm : Form
    {
        private readonly string root, node, stateFile;
        private readonly TextBox database = new TextBox(), archive = new TextBox(), confirmation = new TextBox(), progress = new TextBox();
        private readonly Button submit = new Button();
        private readonly JavaScriptSerializer serializer = new JavaScriptSerializer();
        private bool running;
        private string lastPhase = "waiting_for_input";
        private int? lastWorkerPid, lastExitCode;

        internal BackupForm(string projectRoot, string nodePath, string statePath)
        {
            root = projectRoot; node = nodePath; stateFile = statePath;
            Text = "VivaBelle — backup da homologação";
            ClientSize = new Size(640, 410);
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            Font = new Font("Segoe UI", 10);
            Label explanation = new Label { Left = 20, Top = 16, Width = 600, Height = 50, Text = "Projeto de homologação. Nenhuma restauração será executada.\nA senha PostgreSQL do banco é diferente da senha do site." };
            Controls.Add(explanation);
            AddSecret("Senha PostgreSQL da homologação", database, 78);
            AddSecret("Senha nova do arquivo (14+ caracteres)", archive, 130);
            AddSecret("Confirme a senha do arquivo", confirmation, 182);
            submit.Text = "Criar backup criptografado";
            submit.SetBounds(20, 239, 300, 32);
            submit.Click += async (sender, e) => await StartBackup();
            Controls.Add(submit);
            AcceptButton = submit;
            progress.SetBounds(20, 286, 600, 104);
            progress.Multiline = true; progress.ReadOnly = true;
            progress.ScrollBars = ScrollBars.Vertical;
            progress.Text = "Preencha somente nesta janela. Nenhuma senha deve ser enviada pelo chat.";
            Controls.Add(progress);
            Shown += (sender, e) => WriteState("waiting_for_input", null, null);
            FormClosing += (sender, e) => {
                if (running) { e.Cancel = true; Append("Backup em andamento. Aguarde o resultado antes de fechar."); }
                else WriteState(lastPhase, lastWorkerPid, lastExitCode, true);
            };
        }

        private void AddSecret(string label, TextBox field, int top)
        {
            Controls.Add(new Label { Left = 20, Top = top, Width = 600, Height = 22, Text = label });
            field.SetBounds(20, top + 23, 600, 25);
            field.UseSystemPasswordChar = true;
            field.MaxLength = 1024;
            Controls.Add(field);
        }

        private void Append(string line)
        {
            if (String.IsNullOrEmpty(line)) return;
            if (InvokeRequired) { BeginInvoke(new Action<string>(Append), line); return; }
            progress.AppendText(Environment.NewLine + line);
        }

        private void WriteState(string phase, int? workerPid, int? exitCode, bool closed = false)
        {
            lastPhase = phase; lastWorkerPid = workerPid; lastExitCode = exitCode;
            var state = new Dictionary<string, object> {
                {"phase", phase}, {"guiPid", Process.GetCurrentProcess().Id},
                {"workerPid", workerPid}, {"exitCode", exitCode},
                {"closed", closed},
                {"updatedAt", DateTime.UtcNow.ToString("o")}
            };
            File.WriteAllText(stateFile, serializer.Serialize(state), new UTF8Encoding(false));
        }

        private async Task StartBackup()
        {
            if (running) return;
            if (database.Text.Length == 0 || archive.Text.Length < 14 || archive.Text != confirmation.Text || database.Text == archive.Text)
            {
                progress.Text = "Informe a senha do banco e confirme uma senha diferente para o arquivo, com 14 ou mais caracteres.";
                return;
            }
            running = true; submit.Enabled = false;
            database.Enabled = false; archive.Enabled = false; confirmation.Enabled = false;
            progress.Text = "Preparando a cópia protegida...";
            Process worker = null;
            try
            {
                var start = StartInfo(root, node, Path.Combine(root, "scripts", "backup-staging-database.mjs"));
                worker = new Process { StartInfo = start };
                worker.OutputDataReceived += (sender, e) => Append(e.Data);
                worker.ErrorDataReceived += (sender, e) => Append(e.Data);
                worker.Start();
                WriteState("running", worker.Id, null);
                worker.BeginOutputReadLine(); worker.BeginErrorReadLine();
                SendCredentials(worker, database.Text, archive.Text);
                database.Clear(); archive.Clear(); confirmation.Clear();
                await Task.Run(() => worker.WaitForExit());
                int result = worker.ExitCode;
                WriteState(result == 0 ? "complete" : "failed", worker.Id, result);
                if (result == 0) Append("Banco criptografado. Storage, restauração e cópia externa ainda precisam ser validados.");
            }
            catch
            {
                WriteState("failed", null, 1);
                Append("Não foi possível concluir a cópia. Nenhuma restauração foi iniciada.");
            }
            finally
            {
                if (worker != null) worker.Dispose();
                database.Clear(); archive.Clear(); confirmation.Clear();
                running = false; submit.Enabled = true;
                database.Enabled = true; archive.Enabled = true; confirmation.Enabled = true;
            }
        }
    }
}
