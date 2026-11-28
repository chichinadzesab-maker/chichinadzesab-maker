import numpy as np
import math


def problem1():
    print("=" * 60)
    print("PROBLEM 1: Newton's Method & Modified Newton's Method")
    print("=" * 60)

    def f(x):
        return 1 - 4*x*math.cos(x) + 2*x**2 + math.cos(2*x)

    def df(x):
        return -4*math.cos(x) + 4*x*math.sin(x) + 4*x - 2*math.sin(2*x)

    def d2f(x):
        return 8*math.sin(x) + 4*x*math.cos(x) + 4 - 4*math.cos(2*x)

    tol = 1e-5
    max_iter = 100

    print("\n--- Standard Newton's Method ---")
    p = 0.5
    iterations_standard = 0
    for i in range(max_iter):
        fp = f(p)
        dfp = df(p)
        if abs(dfp) < 1e-15:
            print("Derivative too small, stopping.")
            break
        p_new = p - fp / dfp
        iterations_standard += 1
        print(f"  Iter {i+1}: p = {p_new:.10f}, |f(p)| = {abs(f(p_new)):.2e}")
        if abs(p_new - p) < tol:
            p = p_new
            break
        p = p_new
    print(f"  Solution: p = {p:.10f} in {iterations_standard} iterations")

    print("\n--- Modified Newton's Method (handles multiplicity) ---")
    p = 0.5
    iterations_modified = 0
    for i in range(max_iter):
        fp = f(p)
        dfp = df(p)
        d2fp = d2f(p)
        denom = dfp**2 - fp * d2fp
        if abs(denom) < 1e-15:
            print("Denominator too small, stopping.")
            break
        p_new = p - fp * dfp / denom
        iterations_modified += 1
        print(f"  Iter {i+1}: p = {p_new:.10f}, |f(p)| = {abs(f(p_new)):.2e}")
        if abs(p_new - p) < tol:
            p = p_new
            break
        p = p_new
    print(f"  Solution: p = {p:.10f} in {iterations_modified} iterations")
    print(f"\n  Standard: {iterations_standard} iterations | Modified: {iterations_modified} iterations")
    print("  Modified Newton typically converges faster for repeated roots.")


def problem2():
    print("\n" + "=" * 60)
    print("PROBLEM 2: Newton's Method on f(x) = e^6x + 3(ln2)^2 e^2x - (ln8)e^4x - (ln2)^3")
    print("=" * 60)

    ln2 = math.log(2)
    ln8 = math.log(8)

    def f(x):
        return math.exp(6*x) + 3*(ln2**2)*math.exp(2*x) - ln8*math.exp(4*x) - ln2**3

    def df(x):
        return 6*math.exp(6*x) + 6*(ln2**2)*math.exp(2*x) - 4*ln8*math.exp(4*x)

    def d2f(x):
        return 36*math.exp(6*x) + 12*(ln2**2)*math.exp(2*x) - 16*ln8*math.exp(4*x)

    tol = 0.0002
    max_iter = 100

    print("\n--- Standard Newton's Method ---")
    p_list = [0.0]
    p = 0.0
    for i in range(max_iter):
        fp = f(p)
        dfp = df(p)
        if abs(dfp) < 1e-15:
            break
        p_new = p - fp / dfp
        p_list.append(p_new)
        print(f"  p_{i+1} = {p_new:.8f},  |p_new - p| = {abs(p_new - p):.6f}")
        if abs(p_new - p) < tol:
            p = p_new
            break
        p = p_new
    print(f"  Converged to p = {p:.8f}")

    print("\n--- Accelerated Sequence {p̂_n} via Aitken's Δ² ---")
    p_hat_list = []
    for i in range(len(p_list) - 2):
        p0 = p_list[i]
        p1 = p_list[i+1]
        p2 = p_list[i+2]
        denom = p2 - 2*p1 + p0
        if abs(denom) < 1e-15:
            break
        p_hat = p0 - (p1 - p0)**2 / denom
        p_hat_list.append(p_hat)
        print(f"  p̂_{i} = {p_hat:.10f}")

    if p_hat_list:
        print(f"\n  Final accelerated value: {p_hat_list[-1]:.10f}")
        print("  Aitken acceleration can speed convergence for linearly convergent sequences.")


def problem3():
    print("\n" + "=" * 60)
    print("PROBLEM 3: Steffensen's Method")
    print("=" * 60)

    def g(x):
        return 1 + math.sin(x)**2

    def steffensen_step(p0):
        p1 = g(p0)
        p2 = g(p1)
        denom = p2 - 2*p1 + p0
        if abs(denom) < 1e-15:
            raise ValueError("Denominator too small in Steffensen step.")
        p_new = p0 - (p1 - p0)**2 / denom
        return p_new, p1, p2

    p0_0 = 1.0
    print(f"\n  p0^(0) = {p0_0}")

    p0_1, p1, p2 = steffensen_step(p0_0)
    print(f"  p1    = g(p0^(0)) = {p1:.10f}")
    print(f"  p2    = g(p1)     = {p2:.10f}")
    print(f"  p0^(1) = {p0_1:.10f}")

    p0_2, p1b, p2b = steffensen_step(p0_1)
    print(f"\n  p1    = g(p0^(1)) = {p1b:.10f}")
    print(f"  p2    = g(p1)     = {p2b:.10f}")
    print(f"  p0^(2) = {p0_2:.10f}")


def problem4():
    print("\n" + "=" * 60)
    print("PROBLEM 4: Aitken's Δ² Acceleration")
    print("=" * 60)

    def aitken(p_seq, threshold=5e-2):
        results = []
        for i in range(len(p_seq) - 2):
            p0 = p_seq[i]
            p1 = p_seq[i+1]
            p2 = p_seq[i+2]
            denom = p2 - 2*p1 + p0
            if abs(denom) < 1e-15:
                break
            p_hat = p0 - (p1 - p0)**2 / denom
            results.append((i, p_hat))
            if abs(p_hat) <= threshold:
                break
        return results

    N = 200

    print("\n--- (a) p_n = 1/n ---")
    seq_a = [1/n for n in range(1, N+1)]
    acc_a = aitken(seq_a)
    for i, ph in acc_a:
        print(f"  p̂_{i+1} = {ph:.8f}")
    if acc_a:
        print(f"  Stopped at p̂_{acc_a[-1][0]+1} = {acc_a[-1][1]:.6f} (|p̂| ≤ 0.05)")

    print("\n--- (b) p_n = 1/n² ---")
    seq_b = [1/n**2 for n in range(1, N+1)]
    acc_b = aitken(seq_b)
    for i, ph in acc_b:
        print(f"  p̂_{i+1} = {ph:.8f}")
    if acc_b:
        print(f"  Stopped at p̂_{acc_b[-1][0]+1} = {acc_b[-1][1]:.6f} (|p̂| ≤ 0.05)")

    print("\n  Note: 1/n² converges faster, so Aitken acceleration reaches threshold sooner.")


def problem5():
    print("\n" + "=" * 60)
    print("PROBLEM 5: Superlinear Convergence")
    print("=" * 60)

    print("""
  (a) PROOF SKETCH:
      If p_n → p with order α > 1, then:
        |p_{n+1} - p| ≤ C · |p_n - p|^α  for some constant C > 0.
      
      Therefore:
        |p_{n+1} - p| / |p_n - p| ≤ C · |p_n - p|^(α-1)
      
      Since α > 1, we have α-1 > 0, and since p_n → p,
        |p_n - p| → 0
      
      So: C · |p_n - p|^(α-1) → 0
      
      Thus: lim_{n→∞} |p_{n+1} - p| / |p_n - p| = 0
      
      ∴ {p_n} is superlinearly convergent to p.  □

  (b) PROOF SKETCH for p_n = 1/n^n:
  
      [Superlinear convergence]:
        |p_{n+1} - 0| / |p_n - 0| = (1/(n+1)^(n+1)) / (1/n^n)
                                   = n^n / (n+1)^(n+1)
                                   = (n/(n+1))^n · 1/(n+1)
                                   ≤ 1 · 1/(n+1) → 0  as n → ∞
      
      So {p_n} is superlinearly convergent to 0.

      [Does NOT converge with order α > 1]:
        Suppose it did for some α > 1. Then:
          |p_{n+1}| / |p_n|^α = [n^n / (n+1)^(n+1)] / [1/n^(nα)]
                               = n^(n(1+α)) / (n+1)^(n+1)
        
        Taking logs: n(1+α)·ln(n) - (n+1)·ln(n+1)
        
        For large n: ~ n(1+α)·ln(n) - n·ln(n) = n·α·ln(n) → ∞
        
        But for order α, this ratio must be bounded. Contradiction.
        ∴ {p_n} does not converge with order α for any α > 1.  □
    """)

    print("  --- Numerical Verification for p_n = 1/n^n ---")
    print(f"  {'n':>5}  {'p_n':>15}  {'ratio |p_{n+1}|/|p_n|':>22}")
    for n in range(1, 12):
        pn = 1 / n**n
        pn1 = 1 / (n+1)**(n+1)
        ratio = pn1 / pn
        print(f"  {n:>5}  {pn:>15.6e}  {ratio:>22.6e}")
    print("  Ratios → 0, confirming superlinear convergence.")


if __name__ == "__main__":
    problem1()
    problem2()
    problem3()
    problem4()
    problem5()
