// Windows Job Object host: closes the complete controller/bridge/tunnel/MCP tree
// when the controller exits or this host is terminated. No credentials in argv.
using System;
using System.IO;
using System.Runtime.InteropServices;
class RuntimeHost {
 [StructLayout(LayoutKind.Sequential)] struct BasicLimits { public long ProcessTime,JobTime; public uint Flags; public UIntPtr Min,Max; public uint Active; public UIntPtr Affinity; public uint Priority,Scheduling; }
 [StructLayout(LayoutKind.Sequential)] struct IoCounters { public ulong ReadOps,WriteOps,OtherOps,ReadBytes,WriteBytes,OtherBytes; }
 [StructLayout(LayoutKind.Sequential)] struct ExtendedLimits { public BasicLimits Basic; public IoCounters Io; public UIntPtr ProcessMemory,JobMemory,PeakProcess,PeakJob; }
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] struct Startup { public int Size; public string Reserved,Desktop,Title; public uint X,Y,XSize,YSize,XCount,YCount,Fill,Flags; public ushort Show,Reserved2; public IntPtr ReservedPtr,Input,Output,Error; }
 [StructLayout(LayoutKind.Sequential)] struct ProcessInfo { public IntPtr Process,Thread; public uint Pid,Tid; }
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr a,string name);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetInformationJobObject(IntPtr job,int cls,ref ExtendedLimits info,int size);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr job,IntPtr process);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool CreateProcess(string app,System.Text.StringBuilder command,IntPtr pa,IntPtr ta,bool inherit,uint flags,IntPtr env,string cwd,ref Startup startup,out ProcessInfo info);
 [DllImport("kernel32.dll")] static extern IntPtr GetStdHandle(int n);
 [DllImport("kernel32.dll")] static extern uint ResumeThread(IntPtr thread);
 [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr h,uint ms);
 [DllImport("kernel32.dll")] static extern bool GetExitCodeProcess(IntPtr p,out uint code);
 [DllImport("kernel32.dll")] static extern bool TerminateProcess(IntPtr p,uint code);
 [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
 static int Main() {
  IntPtr job=IntPtr.Zero; ProcessInfo pi=new ProcessInfo();
  try {
   string dir=AppDomain.CurrentDomain.BaseDirectory, exe=Path.Combine(dir,"animate-mcp.exe");
   job=CreateJobObject(IntPtr.Zero,null); if(job==IntPtr.Zero)throw new Exception();
   ExtendedLimits limits=new ExtendedLimits();limits.Basic.Flags=0x2000; // KILL_ON_JOB_CLOSE
   if(!SetInformationJobObject(job,9,ref limits,Marshal.SizeOf(typeof(ExtendedLimits))))throw new Exception();
   Startup si=new Startup();si.Size=Marshal.SizeOf(typeof(Startup));si.Flags=0x100;
   si.Input=GetStdHandle(-10);si.Output=GetStdHandle(-11);si.Error=GetStdHandle(-12);
   // Suspended creation prevents descendants escaping before job assignment.
   if(!CreateProcess(exe,new System.Text.StringBuilder("\""+exe+"\" desktop"),IntPtr.Zero,IntPtr.Zero,true,0x08000004,IntPtr.Zero,dir,ref si,out pi))throw new Exception();
   if(!AssignProcessToJobObject(job,pi.Process)){TerminateProcess(pi.Process,1);throw new Exception();}
   if(ResumeThread(pi.Thread)==0xffffffff)throw new Exception();
   WaitForSingleObject(pi.Process,0xffffffff);uint code;GetExitCodeProcess(pi.Process,out code);return (int)code;
  } catch { Console.Error.WriteLine("Animate MCP runtime host could not start.");return 1; }
  finally {if(job!=IntPtr.Zero)CloseHandle(job);if(pi.Thread!=IntPtr.Zero)CloseHandle(pi.Thread);if(pi.Process!=IntPtr.Zero)CloseHandle(pi.Process);}
 }
}
