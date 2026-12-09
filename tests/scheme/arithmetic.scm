;; Arithmetic and comparison
;; Integers stay integers; anything inexact or uneven gives a decimal.

;; addition
(+ 1 2)
;=> 3
(+ 1 2 3 4)
;=> 10
(+ 5)
;=> 5
(+ -3 3)
;=> 0
(+ 1.5 1.5)
;=> 3.0
(+ 1 2.5)
;=> 3.5
;bug: (+) should be 0, the identity for addition
(+)
;=> 0

;; subtraction
(- 10 4)
;=> 6
(- 10 4 3)
;=> 3
(- 5)
;=> -5
(- 0.5)
;=> -0.5
(- 3 5)
;=> -2

;; multiplication
(* 6 7)
;=> 42
(* 2 3 4)
;=> 24
(* 2 0.5)
;=> 1.0
;bug: (*) should be 1, the identity for multiplication
(*)
;=> 1

;; division
(/ 6 3)
;=> 2
(/ 22 7)
;=> 3.142857142857143
(/ 1 4)
;=> 0.25
(/ 2)
;=> 0.5
(/ 24 2 3)
;=> 4
;bug: division by zero should be an error, not Infinity
(/ 1 0)
;error: zero

;; nesting
(+ 1 (* 2 3))
;=> 7
(* (+ 1 2) (- 10 4))
;=> 18
(/ (+ 3 5) (- 6 2))
;=> 2

;; large numbers
(* 1000000 1000000)
;=> 1000000000000
;bug: integers past 2^53 lose precision and print as decimals
(* 1000000000 1000000000 1000)
;=> 1000000000000000000000

;; comparison
(< 1 2)
;=> #t
(< 2 1)
;=> #f
(< 1 1)
;=> #f
(> 3 2)
;=> #t
(> 2 3)
;=> #f
(< 1 2 3)
;=> #t
(< 1 3 2)
;=> #f
(< 1.5 2)
;=> #t
(> -1 -2)
;=> #t

;; number predicates
(number? 42)
;=> #t
(number? 4.2)
;=> #t
(number? 'a)
;=> #f
(integer? 3)
;=> #t
(integer? (+ 1 2))
;=> #t
(integer? 2.5)
;=> #f
(rational? 2.5)
;=> #t

;; errors
(+ 'a 1)
;error: Arg not a number
(+ "1" 1)
;error: Arg not a number
