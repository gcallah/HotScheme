;; Lists and pairs

;; quoting
'(1 2 3)
;=> ( 1 2 3 )
(quote (a b c))
;=> ( a b c )
'(1 (2 3) (4 (5)))
;=> ( 1 ( 2 3 ) ( 4 ( 5 ) ) )
'a
;=> a
;bug: the empty list and #f are the same object, so () prints as #f
'()
;=> ()

;; car, cdr and friends
(car '(a b c))
;=> a
(cdr '(a b c))
;=> ( b c )
(car '((1 2) 3))
;=> ( 1 2 )
(cadr '(1 2 3))
;=> 2
(cddr '(1 2 3))
;=> ( 3 )
(caddr '(1 2 3))
;=> 3
(cdddr '(1 2 3 4))
;=> ( 4 )
(caar '((1) 2))
;=> 1
(cdar '((1 2) 3))
;=> ( 2 )
(cadar '((1 2) 3))
;=> 2
(caadr '(1 (2 3)))
;=> 2
(cdadr '(1 (2 3)))
;=> ( 3 )
(cddar '((1 2 3)))
;=> ( 3 )
(caaar '(((1))))
;=> 1
;bug: cdaar returns the wrong part of the list
(cdaar '(((1 2))))
;=> ( 2 )
(first '(1 2 3))
;=> 1
(second '(1 2 3))
;=> 2
(rest '(1 2 3))
;=> ( 2 3 )
(list-ref '(a b c) 0)
;=> a
(list-ref '(a b c) 2)
;=> c

;; building lists
(cons 1 '(2 3))
;=> ( 1 2 3 )
(cons '(1 2) '(3 4))
;=> ( ( 1 2 ) 3 4 )
(cons 1 '())
;=> ( 1 )
(append '(1 2) '(3 4))
;=> ( 1 2 3 4 )
(append '(1) '(2) '(3))
;=> ( 1 2 3 )
(append '() '(1))
;=> ( 1 )
(append '(1) '())
;=> ( 1 )
(cons 1 2)
;=> ( 1 . 2 )
;bug: the reader can't read dotted-pair syntax; it crashes on the "."
'(1 . 2)
;=> ( 1 . 2 )

;; length and reverse
(length '(a b c))
;=> 3
(length '())
;=> 0
(length '((1 2) (3 4)))
;=> 2
(reverse '(1 2 3))
;=> ( 3 2 1 )
(reverse '(1 (2 3) 4))
;=> ( 4 ( 2 3 ) 1 )

;; map
(map (lambda (x) (* x x)) '(1 2 3))
;=> ( 1 4 9 )
(map car '((1 2) (3 4)))
;=> ( 1 3 )
(map + '(1 2) '(10 20))
;=> ( 11 22 )

;; membership
(member 3 '(1 2 3 4))
;=> ( 3 4 )
(member 5 '(1 2))
;=> #f
(member '(2) '(1 (2) 3))
;=> ( ( 2 ) 3 )
(memv 2 '(1 2 3))
;=> ( 2 3 )
;bug: memq uses eq?, which says two copies of a symbol differ
(memq 'c '(a b c d))
;=> ( c d )

;; predicates
(list? '(1 2))
;=> #t
(list? 5)
;=> #f
;bug: the empty list should count as a list
(list? '())
;=> #t
(null? '())
;=> #t
(null? '(1))
;=> #f

;; errors
(car '())
;error: Arg not a list
(cdr '())
;error: Arg not a list
(car 5)
;error: Arg not a list
