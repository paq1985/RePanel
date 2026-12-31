# Run only on a machine without an active PAN.
import subprocess
for args,code in [(['--bluetooth'],3),(['--bluetooth','--lan'],2)]:
    result=subprocess.run(['dotnet','app/RePanel.dll',*args],capture_output=True,timeout=10)
    assert result.returncode==code and b'Pairing code' not in result.stdout, result.returncode
    print(args,'PASS')
